import { randomBytes } from "node:crypto";
import { Types } from "mongoose";

import { Invoice } from "../../database/models/invoice.model.js";
import { Customer } from "../../database/models/customer.model.js";
import { Booking } from "../../database/models/booking.model.js";

import { AppError } from "../../shared/errors/app-error.js";

import type {
  CreateInvoiceInput,
  InvoiceListQuery,
  UpdateInvoiceInput,
} from "./invoice.types.js";

function createInvoiceNumber() {
  const date = new Date()
    .toISOString()
    .slice(0, 10)
    .replace(/-/g, "");

  const random = randomBytes(3)
    .toString("hex")
    .toUpperCase();

  return `INV-${date}-${random}`;
}

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function dateFromString(value: string) {
  return new Date(`${value}T00:00:00.000Z`);
}

async function refreshOverdueInvoices(invoiceId?: string) {
  const filter: Record<string, unknown> = {
    status: { $in: ["issued", "partially_paid"] },
    dueDate: { $lt: new Date() },
    balanceDue: { $gt: 0 },
  };

  if (invoiceId) {
    filter._id = invoiceId;
  }

  await Invoice.updateMany(filter, {
    $set: { status: "overdue" },
  });
}

async function getActiveCustomer(customerId: string) {
  const customer = await Customer.findOne({
    _id: customerId,
    status: "active",
  });

  if (!customer) {
    throw new AppError(
      "Customer not found or inactive",
      404,
      "CUSTOMER_NOT_FOUND"
    );
  }

  return customer;
}

async function validateBooking(
  bookingId: string,
  customerId: string
) {
  const booking = await Booking.findOne({
    _id: bookingId,
    isDeleted: false,
  });

  if (!booking) {
    throw new AppError(
      "Booking not found",
      404,
      "BOOKING_NOT_FOUND"
    );
  }

  if (String(booking.customerId) !== customerId) {
    throw new AppError(
      "Booking does not belong to this customer",
      400,
      "BOOKING_CUSTOMER_MISMATCH"
    );
  }

  if (booking.status !== "Completed") {
    throw new AppError(
      "An invoice can only be linked to a completed booking",
      400,
      "BOOKING_NOT_COMPLETED"
    );
  }

  const existingInvoice = await Invoice.findOne({
    booking: booking._id,
    status: { $ne: "cancelled" },
  });

  if (existingInvoice) {
    throw new AppError(
      "An active invoice already exists for this booking",
      409,
      "BOOKING_ALREADY_INVOICED"
    );
  }

  return booking;
}

function calculateItems(items: CreateInvoiceInput["items"]) {
  const calculatedItems = [];

  let subtotal = 0;
  let discountAmount = 0;
  let taxableAmount = 0;
  let taxAmount = 0;

  for (const item of items) {
    const grossAmount = Number(
      (item.quantity * item.unitPrice).toFixed(2)
    );

    const itemDiscount = item.discountAmount ?? 0;

    if (itemDiscount > grossAmount) {
      throw new AppError(
        `Discount cannot exceed the amount for "${item.description}"`,
        400,
        "INVALID_ITEM_DISCOUNT"
      );
    }

    const itemTaxableAmount = Number(
      (grossAmount - itemDiscount).toFixed(2)
    );

    const taxRate = item.taxRate ?? 0;

    const itemTax = Number(
      ((itemTaxableAmount * taxRate) / 100).toFixed(2)
    );

    const lineTotal = Number(
      (itemTaxableAmount + itemTax).toFixed(2)
    );

    calculatedItems.push({
      itemType: item.itemType,
      referenceId: item.referenceId
        ? new Types.ObjectId(item.referenceId)
        : null,
      description: item.description,
      quantity: item.quantity,
      unit: item.unit ?? "unit",
      unitPrice: item.unitPrice,
      discountAmount: itemDiscount,
      taxableAmount: itemTaxableAmount,
      taxRate,
      taxAmount: itemTax,
      lineTotal,
    });

    subtotal += grossAmount;
    discountAmount += itemDiscount;
    taxableAmount += itemTaxableAmount;
    taxAmount += itemTax;
  }

  subtotal = Number(subtotal.toFixed(2));
  discountAmount = Number(discountAmount.toFixed(2));
  taxableAmount = Number(taxableAmount.toFixed(2));
  taxAmount = Number(taxAmount.toFixed(2));

  return {
    items: calculatedItems,
    subtotal,
    discountAmount,
    taxableAmount,
    taxAmount,
    totalAmount: Number((taxableAmount + taxAmount).toFixed(2)),
  };
}

function createCustomerSnapshot(customer: {
  name: string;
  phone: string;
  email?: string;
  gstin?: string;
  address: {
    addressLine1: string;
    addressLine2?: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  };
}) {
  return {
    name: customer.name,
    phone: customer.phone,
    email: customer.email ?? "",
    gstin: customer.gstin ?? "",
    address: {
      addressLine1: customer.address.addressLine1,
      addressLine2: customer.address.addressLine2 ?? "",
      city: customer.address.city,
      state: customer.address.state,
      postalCode: customer.address.postalCode,
      country: customer.address.country,
    },
  };
}

export async function createInvoice(
  input: CreateInvoiceInput,
  userId: string
) {
  const customer = await getActiveCustomer(input.customer);

  if (input.booking) {
    await validateBooking(input.booking, input.customer);
  }

  const totals = calculateItems(input.items);

  const invoiceDate = input.invoiceDate
    ? dateFromString(input.invoiceDate)
    : new Date();

  const dueDate = dateFromString(input.dueDate);

  if (dueDate < invoiceDate) {
    throw new AppError(
      "Due date cannot be before invoice date",
      400,
      "INVALID_INVOICE_DATES"
    );
  }

  const invoice = await Invoice.create({
    invoiceNumber: createInvoiceNumber(),

    customer: customer._id,
    customerSnapshot: createCustomerSnapshot(customer),

    booking: input.booking
      ? new Types.ObjectId(input.booking)
      : null,

    ...totals,

    invoiceDate,
    dueDate,

    paidAmount: 0,
    balanceDue: totals.totalAmount,

    status: "draft",

    notes: input.notes,
    termsAndConditions: input.termsAndConditions,

    createdBy: new Types.ObjectId(userId),
  });

  return invoice;
}

export async function getInvoices(query: InvoiceListQuery) {
  await refreshOverdueInvoices();

  const {
    page,
    limit,
    search,
    customer,
    booking,
    status,
    from,
    to,
    sortBy,
    sortOrder,
  } = query;

  const filter: Record<string, unknown> = {};

  if (customer) {
    filter.customer = new Types.ObjectId(customer);
  }

  if (booking) {
    filter.booking = new Types.ObjectId(booking);
  }

  if (status) {
    filter.status = status;
  }

  if (from || to) {
    const dateFilter: Record<string, Date> = {};

    if (from) {
      dateFilter.$gte = dateFromString(from);
    }

    if (to) {
      dateFilter.$lte = new Date(`${to}T23:59:59.999Z`);
    }

    filter.invoiceDate = dateFilter;
  }

  if (search) {
    const regex = new RegExp(escapeRegex(search), "i");

    const matchingCustomers = await Customer.find({
      $or: [
        { name: regex },
        { customerCode: regex },
        { phone: regex },
      ],
    }).select("_id");

    filter.$or = [
      { invoiceNumber: regex },
      { "customerSnapshot.name": regex },
      { "customerSnapshot.phone": regex },
      {
        customer: {
          $in: matchingCustomers.map((item) => item._id),
        },
      },
    ];
  }

  const skip = (page - 1) * limit;
  const direction = sortOrder === "asc" ? 1 : -1;

  const [data, total] = await Promise.all([
    Invoice.find(filter)
      .populate("customer", "customerCode name phone email")
      .populate("booking", "bookingCode date status")
      .sort({ [sortBy]: direction })
      .skip(skip)
      .limit(limit)
      .lean(),

    Invoice.countDocuments(filter),
  ]);

  return {
    data,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function getInvoiceById(id: string) {
  await refreshOverdueInvoices(id);

  const invoice = await Invoice.findById(id)
    .populate("customer", "customerCode name phone email")
    .populate("booking", "bookingCode date time status")
    .populate("createdBy", "name email")
    .populate("updatedBy", "name email")
    .lean();

  if (!invoice) {
    throw new AppError(
      "Invoice not found",
      404,
      "INVOICE_NOT_FOUND"
    );
  }

  return invoice;
}

export async function updateInvoice(
  id: string,
  input: UpdateInvoiceInput,
  userId: string
) {
  const invoice = await Invoice.findById(id);

  if (!invoice) {
    throw new AppError(
      "Invoice not found",
      404,
      "INVOICE_NOT_FOUND"
    );
  }

  if (invoice.status !== "draft") {
    throw new AppError(
      "Only draft invoices can be edited",
      400,
      "INVOICE_NOT_EDITABLE"
    );
  }

  if (input.items) {
    const totals = calculateItems(input.items);

    invoice.items = totals.items as typeof invoice.items;
    invoice.subtotal = totals.subtotal;
    invoice.discountAmount = totals.discountAmount;
    invoice.taxableAmount = totals.taxableAmount;
    invoice.taxAmount = totals.taxAmount;
    invoice.totalAmount = totals.totalAmount;
    invoice.balanceDue = totals.totalAmount;
  }

  if (input.invoiceDate) {
    invoice.invoiceDate = dateFromString(input.invoiceDate);
  }

  if (input.dueDate) {
    invoice.dueDate = dateFromString(input.dueDate);
  }

  if (invoice.dueDate < invoice.invoiceDate) {
    throw new AppError(
      "Due date cannot be before invoice date",
      400,
      "INVALID_INVOICE_DATES"
    );
  }

  if (input.notes !== undefined) {
    invoice.notes = input.notes;
  }

  if (input.termsAndConditions !== undefined) {
    invoice.termsAndConditions = input.termsAndConditions;
  }

  invoice.updatedBy = new Types.ObjectId(userId);

  await invoice.save();

  return invoice;
}

export async function issueInvoice(
  id: string,
  userId: string
) {
  const invoice = await Invoice.findById(id);

  if (!invoice) {
    throw new AppError(
      "Invoice not found",
      404,
      "INVOICE_NOT_FOUND"
    );
  }

  if (invoice.status !== "draft") {
    throw new AppError(
      "Only draft invoices can be issued",
      400,
      "INVOICE_NOT_DRAFT"
    );
  }

  invoice.status = "issued";
  invoice.issuedAt = new Date();
  invoice.updatedBy = new Types.ObjectId(userId);

  await invoice.save();

  return invoice;
}

export async function cancelInvoice(
  id: string,
  reason: string,
  userId: string
) {
  const invoice = await Invoice.findById(id);

  if (!invoice) {
    throw new AppError(
      "Invoice not found",
      404,
      "INVOICE_NOT_FOUND"
    );
  }

  if (invoice.status === "cancelled") {
    throw new AppError(
      "Invoice is already cancelled",
      400,
      "INVOICE_ALREADY_CANCELLED"
    );
  }

  if (invoice.status === "paid" || invoice.paidAmount > 0) {
    throw new AppError(
      "An invoice with received payments cannot be cancelled",
      400,
      "INVOICE_HAS_PAYMENTS"
    );
  }

  invoice.status = "cancelled";
  invoice.cancelledAt = new Date();
  invoice.cancellationReason = reason;
  invoice.updatedBy = new Types.ObjectId(userId);

  await invoice.save();

  return invoice;
}

export async function getCustomerInvoices(
  customerId: string,
  page: number,
  limit: number
): Promise<{
  customer: unknown;
  data: unknown[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}> {
  await refreshOverdueInvoices();

  const customer = await Customer.findById(customerId).lean();

  if (!customer) {
    throw new AppError(
      "Customer not found",
      404,
      "CUSTOMER_NOT_FOUND"
    );
  }

  const filter = {
    customer: new Types.ObjectId(customerId),
  };

  const skip = (page - 1) * limit;

  const [data, total] = await Promise.all([
    Invoice.find(filter)
      .populate("booking", "bookingCode date status")
      .sort({ invoiceDate: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    Invoice.countDocuments(filter),
  ]);

  return {
    customer,
    data,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function getInvoiceSummary() {
  await refreshOverdueInvoices();

  const [statusSummary, totals] = await Promise.all([
    Invoice.aggregate([
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
          amount: { $sum: "$totalAmount" },
          paidAmount: { $sum: "$paidAmount" },
          balanceDue: { $sum: "$balanceDue" },
        },
      },
    ]),

    Invoice.aggregate([
      {
        $match: {
          status: { $ne: "cancelled" },
        },
      },
      {
        $group: {
          _id: null,
          totalInvoices: { $sum: 1 },
          totalAmount: { $sum: "$totalAmount" },
          totalPaid: { $sum: "$paidAmount" },
          totalOutstanding: { $sum: "$balanceDue" },
        },
      },
    ]),
  ]);

  return {
    statuses: statusSummary,
    totals: totals[0] ?? {
      totalInvoices: 0,
      totalAmount: 0,
      totalPaid: 0,
      totalOutstanding: 0,
    },
  };
}