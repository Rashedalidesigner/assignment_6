import bcrypt from "bcryptjs";
import {
  Status,
  UserRole,
} from "../../../../prisma/schema/generated/prisma/enums";
import { prisma } from "../../lib/prisma";
import {
  ITechnician,
  ItechnicianInfo,
  TechnicianApproved,
  TechnicianUser,
} from "./technician.interface";
import config from "../../config";
import generateRandomPassword from "../../utils/randomPassword";
import path from "path";
import ejs from "ejs";
import { sendEmail } from "../../lib/brevo";

const getTechnician = async () => {
  const technician = await prisma.technician.findMany({
    include: {
      user: true,
      zone:true
    },
  });
  return technician;
};

const getTechnicianById = async (id: string) => {
  const technician = await prisma.technician.findUnique({
    where: {
      id,
    },
  });
  return technician;
};

const applayTechnician = async (data: ITechnician) => {
  const {
    name,
    email,
    experienceYears,
    specialization,
    phone,
    address,
    zoneId,
  } = data;

  console.log(data,"from frontent");
   const existingUser = await prisma.user.findFirst({
    where: {
      OR: [
        { email },
        { phone },
      ],
    },
  });
console.log(existingUser,"form bakend")
  if (existingUser) {
    throw new Error("User Already Exits");
  }

  
console.log(existingUser,"database data");
  const technician = await prisma.user.create({
    data: {
      name: name,
      email,
      role: UserRole.TECHNICIAN,
      phone,
      technician: {
        create: {
          experienceYears,
          specialization,
          address,
          zoneId,
        },
      },
    },
  });
  return technician;
};

const approviedTechnician = async (
  id: string,
  user: TechnicianUser,
  payload: TechnicianApproved,
) => {
  const { status } = payload;
  const { email } = user;

  const technicianRecord = await prisma.technician.findFirst({
    where: {
      id,
    },
    include: {
      user: true,
    },
  });

  if (!technicianRecord?.user.email) {
    throw new Error("Technician email not found");
  }

    const verifyuser = await prisma.user.findUnique({
    where: { email },
    include: {
      staff: true,
    },
  });

  if (verifyuser?.staff.some((staff) => staff.zoneId === technicianRecord?.zoneId)){
    throw new Error("Authrized Error");
  }

  if (status == "REJECTED") {
    const templatePath = path.join(
      process.cwd(),
      "src/app/templates/technician-rejected-email.ejs",
    );

    const html = await ejs.renderFile(templatePath, {
      fullName: technicianRecord?.user.name,
      email: technicianRecord?.user.email,
      role: technicianRecord?.user.role,
      companyName: "City Complaint Services",
      rejectionReason: "Your submitted information could not be verified.",
    });

    await sendEmail({
      to: technicianRecord.user.email,
      subject: "Email Verification",
      html,
    });
  }

  if (status === "APROVED") {
    const password = generateRandomPassword();
    const hashedpassword = bcrypt.hashSync(
      password,
      Number(config.bcrypt_salt_rounds),
    );
    const approvied = await prisma.user.update({
      where: {
        id: technicianRecord?.userId,
      },
      data: {
        Status: status,
        isemailVerified: true,
        password: hashedpassword,
      },
    });
    const templatePath = path.join(
      process.cwd(),
      "src/app/templates/technician-welcome-email.ejs",
    );

    const html = await ejs.renderFile(templatePath, {
      name: technicianRecord?.user.name,
      email: technicianRecord?.user.email,
      employeeId: technicianRecord?.id,
      password: password,
      loginUrl: "http://localhost:5000/api/auth/login",
    });

    await sendEmail({
      to: technicianRecord?.user.email,
      subject: "Email Verification",
      html,
    });
  }
};

const createMultipleTechnician = async (payload: ITechnician[]) => {
  const result = await prisma.technician.createMany({ data: payload });
  return result;
};

const changeZoneTechnician = async (id: string, zoneId: string) => {
  const updateTechnician = await prisma.technician.update({
    where: {
      id,
    },
    data: {
      zoneId: zoneId,
    },
  });
  return updateTechnician;
};

const deleteTechnician = async (id: string) => {
  const technician = await prisma.technician.delete({
    where: {
      id,
    },
  });
  return technician;
};

export const TechnicianService = {
  getTechnician,
  getTechnicianById,
  createMultipleTechnician,
  changeZoneTechnician,
  applayTechnician,
  approviedTechnician,
  deleteTechnician,
};
