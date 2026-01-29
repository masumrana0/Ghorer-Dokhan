import status from "http-status";
import catchAsync from "@/app/(backend)/_core/shared/catch-async";
import sendResponse from "@/app/(backend)/_core/shared/api-response";
import { LedgerService } from "./ledger.service";

const addDue = catchAsync(async (req: Request) => {
  const result = await LedgerService.addDue(req);

  return sendResponse({
    statusCode: status.CREATED,
    message: "Due added successfully",
    data: result,
  });
});

const addDeposit = catchAsync(async (req: Request) => {
  const result = await LedgerService.addDeposit(req);

  return sendResponse({
    statusCode: status.CREATED,
    message: "Deposit added successfully",
    data: result,
  });
});

const addAdjustment = catchAsync(async (req: Request) => {
  const result = await LedgerService.addAdjustment(req);

  return sendResponse({
    statusCode: status.CREATED,
    message: "Adjustment added successfully",
    data: result,
  });
});

const getCustomerLedger = catchAsync(async (req: Request) => {
  const { pathname } = new URL(req.url);
  const customerId = pathname.split("/").pop();

  if (!customerId) {
    return sendResponse({
      statusCode: status.BAD_REQUEST,
      message: "Customer id is required",
      data: null,
    });
  }

  const result = await LedgerService.getCustomerLedger(req, customerId);

  return sendResponse({
    statusCode: status.OK,
    message: "Ledger fetched successfully",
    data: result,
  });
});

const getDashboardStats = catchAsync(async () => {
  const result = await LedgerService.getDashboardStats();

  return sendResponse({
    statusCode: status.OK,
    message: "Dashboard stats fetched successfully",
    data: result,
  });
});

const sendDailyReminders = catchAsync(async (req: Request) => {
  const cronSecret = process.env.CRON_SECRET;
  const requestSecret = req.headers.get("x-cron-secret");
  const skipAuth = Boolean(cronSecret && cronSecret === requestSecret);

  const result = await LedgerService.sendDailyReminders(skipAuth);

  return sendResponse({
    statusCode: status.OK,
    message: "Daily reminders sent",
    data: result,
  });
});

export const LedgerController = {
  addDue,
  addDeposit,
  addAdjustment,
  getCustomerLedger,
  getDashboardStats,
  sendDailyReminders,
};
