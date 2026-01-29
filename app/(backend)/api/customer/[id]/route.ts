import { CustomerController } from "@/app/(backend)/_modules/customer/customer.controller";

export const GET = CustomerController.getCustomerProfile;
export const PATCH = CustomerController.updateCustomer;
export const DELETE = CustomerController.deleteCustomer;
