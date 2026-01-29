import status from "http-status";
import catchAsync from "@/app/(backend)/_core/shared/catch-async";
import sendResponse from "@/app/(backend)/_core/shared/api-response";
import { CustomerService } from "./customer.service";

const createCustomer = catchAsync(async (req: Request) => {
  const result = await CustomerService.createCustomer(req);

  return sendResponse({
    statusCode: status.CREATED,
    message: "Customer created successfully",
    data: result,
  });
});

const getAllCustomers = catchAsync(async () => {
  const result = await CustomerService.getAllCustomers();

  return sendResponse({
    statusCode: status.OK,
    message: "Customers fetched successfully",
    data: result,
  });
});

const getCustomerProfile = catchAsync(async (req: Request) => {
  const { pathname } = new URL(req.url);
  const customerId = pathname.split("/").pop();

  if (!customerId) {
    return sendResponse({
      statusCode: status.BAD_REQUEST,
      message: "Customer id is required",
      data: null,
    });
  }

  const result = await CustomerService.getCustomerProfile(customerId);

  return sendResponse({
    statusCode: status.OK,
    message: "Customer profile fetched successfully",
    data: result,
  });
});

const updateCustomer = catchAsync(async (req: Request) => {
  const { pathname } = new URL(req.url);
  const customerId = pathname.split("/").pop();

  if (!customerId) {
    return sendResponse({
      statusCode: status.BAD_REQUEST,
      message: "Customer id is required",
      data: null,
    });
  }

  const result = await CustomerService.updateCustomer(req, customerId);

  return sendResponse({
    statusCode: status.OK,
    message: "Customer updated successfully",
    data: result,
  });
});

const deleteCustomer = catchAsync(async (req: Request) => {
  const { pathname } = new URL(req.url);
  const customerId = pathname.split("/").pop();

  if (!customerId) {
    return sendResponse({
      statusCode: status.BAD_REQUEST,
      message: "Customer id is required",
      data: null,
    });
  }

  await CustomerService.deleteCustomer(customerId);

  return sendResponse({
    statusCode: status.OK,
    message: "Customer deleted successfully",
    data: null,
  });
});

export const CustomerController = {
  createCustomer,
  getAllCustomers,
  getCustomerProfile,
  updateCustomer,
  deleteCustomer,
};
