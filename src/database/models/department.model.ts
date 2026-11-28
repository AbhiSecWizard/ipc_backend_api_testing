import {
  Schema,
  model,
  type HydratedDocument
} from "mongoose";

export interface IDepartment {
  departmentCode: string;
  name: string;
  description?: string;
  departmentHead?: Schema.Types.ObjectId;
  parentDepartment?: Schema.Types.ObjectId;
  status: "active" | "inactive";
  createdBy: Schema.Types.ObjectId;
  updatedBy?: Schema.Types.ObjectId;
  isDeleted: boolean;
  deletedAt?: Date;
  deletedBy?: Schema.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export type DepartmentDocument =
  HydratedDocument<IDepartment>;

const departmentSchema = new Schema<IDepartment>(
  {
    departmentCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true
    },

    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100
    },

    description: {
      type: String,
      trim: true,
      maxlength: 1000
    },

    departmentHead: {
      type: Schema.Types.ObjectId,
      ref: "Employee"
    },

    parentDepartment: {
      type: Schema.Types.ObjectId,
      ref: "Department"
    },

    status: {
      type: String,
      enum: ["active", "inactive"],
      default: "active",
      index: true
    },

    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: "User"
    },

    isDeleted: {
      type: Boolean,
      default: false,
      index: true
    },

    deletedAt: Date,

    deletedBy: {
      type: Schema.Types.ObjectId,
      ref: "User"
    }
  },
  {
    timestamps: true,
    versionKey: false
  }
);

departmentSchema.index({
  name: 1,
  isDeleted: 1
});

departmentSchema.index({
  parentDepartment: 1,
  status: 1
});

export const Department = model<IDepartment>(
  "Department",
  departmentSchema
);