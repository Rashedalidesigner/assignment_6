import { Status, UserRole } from "../../../../prisma/schema/generated/prisma/enums";
import { IRegistercitizenPayload } from "../auth/auth.interface";

export interface ITechnician extends IRegistercitizenPayload {
  id: string;
  userId: string;
  experienceYears: number;
  specialization: string[];
  status: Status;
  address: string;
  zoneId: string;
}

export interface ItechnicianInfo {
  email: string;
  id: string;
  status: Status;
}

export interface TechnicianApproved {
  email: string;
  status: Status;
}

export interface TechnicianUser {
  name: string;
  email: string;
  role:UserRole;
}
