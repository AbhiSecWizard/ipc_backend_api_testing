
// import mongoose, { Schema, Types } from "mongoose";

// export const EMPLOYEE_GENDERS = ["Male", "Female", "Other"] as const;
// export const EMPLOYMENT_TYPES = ["Full-time", "Part-time", "Contract", "Intern"] as const;
// export const EMPLOYEE_STATUSES = ["Active", "Inactive"] as const;
// export const TECHNICIAN_AVAILABILITIES = ["Available", "On Job", "Off Duty"] as const;

// export type EmployeeGender = (typeof EMPLOYEE_GENDERS)[number];
// export type EmploymentType = (typeof EMPLOYMENT_TYPES)[number];
// export type EmployeeStatus = (typeof EMPLOYEE_STATUSES)[number];
// export type TechnicianAvailability = (typeof TECHNICIAN_AVAILABILITIES)[number];

// export interface IEmployee {
//   employeeCode: string;
//   name: string;
//   photo?: string;
//   gender: EmployeeGender;
//   mobile: string;
//   email: string;
//   address: string;
//   emergencyContact?: string;
//   department: string;
//   designation: string;
//   joiningDate: string;
//   dob?: string;
//   employmentType: EmploymentType;
//   salary: number;
//   status: EmployeeStatus;
//   isTechnician: boolean;
//   availability: TechnicianAvailability;

//   hrms?: {
//     employeeCategory?: "permanent" | "contract" | "temporary" | "intern";
//     reportingManager?: Types.ObjectId;
//     workLocation?: string;
//     probationEndDate?: Date;
//     confirmationDate?: Date;
//     noticePeriodDays?: number;
//     emergencyContact?: {
//       name?: string;
//       relationship?: string;
//       phone?: string;
//     };
//     documents?: {
//       documentType?: string;
//       documentName?: string;
//       documentUrl?: string;
//       uploadedAt?: Date;
//     }[];
//   };

//   createdBy: Types.ObjectId;
//   updatedBy?: Types.ObjectId | null;
//   isDeleted: boolean;
//   deletedAt?: Date | null;
//   deletedBy?: Types.ObjectId | null;
//   createdAt: Date;
//   updatedAt: Date;
// }

// const employeeSchema = new Schema<IEmployee>(
//   {
//     employeeCode: {
//       type: String,
//       required: true,
//       unique: true,
//       trim: true,
//       uppercase: true,
//     },

//     name: {
//       type: String,
//       required: true,
//       trim: true,
//       minlength: 2,
//       maxlength: 150,
//     },

//     photo: {
//       type: String,
//       trim: true,
//       maxlength: 2048,
//     },

//     gender: {
//       type: String,
//       enum: EMPLOYEE_GENDERS,
//       required: true,
//     },

//     mobile: {
//       type: String,
//       required: true,
//       trim: true,
//       maxlength: 20,
//     },

//     email: {
//       type: String,
//       required: true,
//       trim: true,
//       lowercase: true,
//       maxlength: 254,
//     },

//     address: {
//       type: String,
//       required: true,
//       trim: true,
//       maxlength: 1000,
//     },

//     emergencyContact: {
//       type: String,
//       trim: true,
//       maxlength: 100,
//     },

//     department: {
//       type: String,
//       required: true,
//       trim: true,
//       maxlength: 100,
//     },

//     designation: {
//       type: String,
//       required: true,
//       trim: true,
//       maxlength: 100,
//     },

//     joiningDate: {
//       type: String,
//       required: true,
//       match: /^\d{4}-\d{2}-\d{2}$/,
//     },

//     dob: {
//       type: String,
//       match: /^\d{4}-\d{2}-\d{2}$/,
//     },

//     employmentType: {
//       type: String,
//       enum: EMPLOYMENT_TYPES,
//       default: "Full-time",
//       required: true,
//     },

//     salary: {
//       type: Number,
//       min: 0,
//       default: 0,
//       required: true,
//     },

//     status: {
//       type: String,
//       enum: EMPLOYEE_STATUSES,
//       default: "Active",
//       required: true,
//       index: true,
//     },

//     isTechnician: {
//       type: Boolean,
//       default: false,
//       index: true,
//     },

//     availability: {
//       type: String,
//       enum: TECHNICIAN_AVAILABILITIES,
//       default: "Available",
//       required: true,
//       index: true,
//     },

//     hrms: {
//       employeeCategory: {
//         type: String,
//         enum: ["permanent", "contract", "temporary", "intern"],
//         default: "permanent",
//       },

//       reportingManager: {
//         type: Schema.Types.ObjectId,
//         ref: "Employee",
//       },

//       workLocation: {
//         type: String,
//         trim: true,
//         maxlength: 200,
//       },

//       probationEndDate: Date,

//       confirmationDate: Date,

//       noticePeriodDays: {
//         type: Number,
//         min: 0,
//         default: 30,
//       },

//       emergencyContact: {
//         name: {
//           type: String,
//           trim: true,
//         },

//         relationship: {
//           type: String,
//           trim: true,
//         },

//         phone: {
//           type: String,
//           trim: true,
//         },
//       },

//       documents: [
//         {
//           documentType: {
//             type: String,
//             enum: [
//               "identity",
//               "address",
//               "education",
//               "experience",
//               "offer_letter",
//               "appointment_letter",
//               "other",
//             ],
//           },

//           documentName: {
//             type: String,
//             trim: true,
//           },

//           documentUrl: {
//             type: String,
//             trim: true,
//           },

//           uploadedAt: {
//             type: Date,
//             default: Date.now,
//           },
//         },
//       ],
//     },

//     createdBy: {
//       type: Schema.Types.ObjectId,
//       ref: "User",
//       required: true,
//     },

//     updatedBy: {
//       type: Schema.Types.ObjectId,
//       ref: "User",
//       default: null,
//     },

//     isDeleted: {
//       type: Boolean,
//       default: false,
//       index: true,
//     },

//     deletedAt: {
//       type: Date,
//       default: null,
//     },

//     deletedBy: {
//       type: Schema.Types.ObjectId,
//       ref: "User",
//       default: null,
//     },
//   },
//   {
//     timestamps: true,
//     versionKey: false,
//   }
// );

// employeeSchema.index({
//   isTechnician: 1,
//   status: 1,
//   availability: 1,
//   isDeleted: 1,
// });

// employeeSchema.index(
//   { email: 1 },
//   {
//     unique: true,
//     partialFilterExpression: { isDeleted: false },
//   }
// );

// employeeSchema.index(
//   { mobile: 1 },
//   {
//     unique: true,
//     partialFilterExpression: { isDeleted: false },
//   }
// );

// export const Employee =
//   mongoose.models.Employee ||
//   mongoose.model<IEmployee>("Employee", employeeSchema);


import mongoose, { Schema, Types } from "mongoose";

// Employee constants
export const EMPLOYEE_GENDERS = ["Male", "Female", "Other"] as const;

export const EMPLOYMENT_TYPES = [
  "Full-time",
  "Part-time",
  "Contract",
  "Intern",
] as const;

export const EMPLOYEE_STATUSES = ["Active", "Inactive"] as const;

export const TECHNICIAN_AVAILABILITIES = [
  "Available",
  "On Job",
  "Off Duty",
] as const;

// Employee types
export type EmployeeGender = (typeof EMPLOYEE_GENDERS)[number];
export type EmploymentType = (typeof EMPLOYMENT_TYPES)[number];
export type EmployeeStatus = (typeof EMPLOYEE_STATUSES)[number];

export type TechnicianAvailability =
  (typeof TECHNICIAN_AVAILABILITIES)[number];

// Employee interface
export interface IEmployee {
  employeeCode: string;
  name: string;
  photo?: string;
  gender: EmployeeGender;
  mobile: string;
  email: string;
  address: string;
  emergencyContact?: string;
  department: string;
  designation: string;
  joiningDate: string;
  dob?: string;
  employmentType: EmploymentType;
  salary: number;
  status: EmployeeStatus;
  isTechnician: boolean;
  availability: TechnicianAvailability;

  hrms?: {
    employeeCategory?: "permanent" | "contract" | "temporary" | "intern";
    reportingManager?: Types.ObjectId;
    workLocation?: string;
    probationEndDate?: Date;
    confirmationDate?: Date;
    noticePeriodDays?: number;

    emergencyContact?: {
      name?: string;
      relationship?: string;
      phone?: string;
    };

    documents?: {
      documentType?: string;
      documentName?: string;
      documentUrl?: string;
      uploadedAt?: Date;
    }[];
  };

  createdBy: Types.ObjectId;
  updatedBy?: Types.ObjectId | null;
  isDeleted: boolean;
  deletedAt?: Date | null;
  deletedBy?: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

// Employee schema
const employeeSchema = new Schema<IEmployee>(
  {
    employeeCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 150,
    },

    photo: {
      type: String,
      trim: true,
      maxlength: 2048,
    },

    gender: {
      type: String,
      enum: EMPLOYEE_GENDERS,
      required: true,
    },

    mobile: {
      type: String,
      required: true,
      trim: true,
      maxlength: 20,
    },

    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
    },

    address: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },

    emergencyContact: {
      type: String,
      trim: true,
      maxlength: 100,
    },

    department: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    designation: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    joiningDate: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },

    dob: {
      type: String,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },

    employmentType: {
      type: String,
      enum: EMPLOYMENT_TYPES,
      default: "Full-time",
      required: true,
    },

    salary: {
      type: Number,
      min: 0,
      default: 0,
      required: true,
    },

    status: {
      type: String,
      enum: EMPLOYEE_STATUSES,
      default: "Active",
      required: true,
      index: true,
    },

    isTechnician: {
      type: Boolean,
      default: false,
      index: true,
    },

    availability: {
      type: String,
      enum: TECHNICIAN_AVAILABILITIES,
      default: "Available",
      required: true,
      index: true,
    },

    hrms: {
      employeeCategory: {
        type: String,
        enum: ["permanent", "contract", "temporary", "intern"],
        default: "permanent",
      },

      reportingManager: {
        type: Schema.Types.ObjectId,
        ref: "Employee",
      },

      workLocation: {
        type: String,
        trim: true,
        maxlength: 200,
      },

      probationEndDate: Date,

      confirmationDate: Date,

      noticePeriodDays: {
        type: Number,
        min: 0,
        default: 30,
      },

      emergencyContact: {
        name: {
          type: String,
          trim: true,
        },

        relationship: {
          type: String,
          trim: true,
        },

        phone: {
          type: String,
          trim: true,
        },
      },

      documents: [
        {
          documentType: {
            type: String,
            enum: [
              "identity",
              "address",
              "education",
              "experience",
              "offer_letter",
              "appointment_letter",
              "other",
            ],
          },

          documentName: {
            type: String,
            trim: true,
          },

          documentUrl: {
            type: String,
            trim: true,
          },

          uploadedAt: {
            type: Date,
            default: Date.now,
          },
        },
      ],
    },

    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },

    deletedAt: {
      type: Date,
      default: null,
    },

    deletedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Indexes
employeeSchema.index({
  isTechnician: 1,
  status: 1,
  availability: 1,
  isDeleted: 1,
});

employeeSchema.index(
  { email: 1 },
  {
    unique: true,
    partialFilterExpression: { isDeleted: false },
  }
);

employeeSchema.index(
  { mobile: 1 },
  {
    unique: true,
    partialFilterExpression: { isDeleted: false },
  }
);

// Reuse existing model or create a new one
export const Employee: mongoose.Model<IEmployee> =
  (mongoose.models.Employee as mongoose.Model<IEmployee> | undefined) ??
  mongoose.model<IEmployee>("Employee", employeeSchema);
