
import { prisma } from "../../lib/prisma";
import { Location } from "./location.interface";

const getLocation = async () => {
  const result = await prisma.zone.findMany();
  return result;
};

const getLocationById = async (id: string) => {
  const result = await prisma.zone.findFirst({
    where: {
      id,
    },
  });
  return result;
};

const createLocation = async (payload: Location) => {
  const result = await prisma.zone.create({
    data:payload,
  });
  return result;
};

const createManyLocation = async (payload: Location[]) => {
  const result = await prisma.zone.createMany({
    data: payload,
    skipDuplicates: true,
  });
  return result;
};

const updateLocation = async (payload: Location, id: string) => {
  const result = await prisma.zone.update({
    where: {
      id,
    },
    data: payload
  });
  return result;
};

const deleteLocation = async (id: string) => {
  const result = await prisma.zone.delete({
    where: {
      id,
    },
  });
  return result;
};

export const LocationServices = {
  getLocationById,
  getLocation,
  createManyLocation,
  createLocation,
  updateLocation,
  deleteLocation,
};
