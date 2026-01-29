import { CustomerController } from "@/app/(backend)/_modules/customer/customer.controller";

export const GET = CustomerController.getAllCustomers;
export const POST = CustomerController.createCustomer;
