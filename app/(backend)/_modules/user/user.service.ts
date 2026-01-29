import { Auth, requireAuth } from "../../_core/error-handler/auth";
import { ApiErrors } from "../../_core/errors/api-error";
import { passwordHelper } from "../../_core/helper/password-security";
import { prisma } from "@/lib/prisma";

const createUser = async (req: Request) => {
  // await requireAuth();
  const { password, ...payload } = await req.json();

  // Check if user already exists
  const existingUser = await prisma.user.findUnique({
    where: {
      email: payload.email,
    },
  });

  if (existingUser) {
    throw ApiErrors.BadRequest("This email already existed");
  }

  // Hash password
  const hashedPassword = await passwordHelper.convertHashPassword(password);

  const readyData = { ...payload, password: hashedPassword };

  // Create user
  const user = await prisma.user.create({
    data: readyData,
  });

  // Remove password from response
  const { password: _, ...userWithoutPassword } = user;

  return userWithoutPassword;
};

const getLoggedInUser = async () => {
  const auth = Auth.getInstance();
  const session = await auth.requireAuth();

  const user = await prisma.user.findUnique({
    where: { id: session.id },
  });
  if (!user) {
    throw ApiErrors.NotFound("User not found");
  }
  const { password, ...safeUser } = user;
  return safeUser;
};

const getAllUser = async () => {
  const auth = Auth.getInstance();
  await auth.requireAuth();
  const result = await prisma.user.findMany({});
  return result;
};

const updateLoggedInUser = async (req: Request) => {
  const auth = Auth.getInstance();
  const session = await auth.requireAuth();

  const body = await req.json();

  const id = session.id;

  const isExistUser = await prisma.user.findUnique({
    where: { id },
  });

  if (!isExistUser) {
    throw ApiErrors.NotFound("User not found");
  }

  // Validate that body has at least one field to update
  if (!body || Object.keys(body).length === 0) {
    throw ApiErrors.BadRequest("No fields provided for update");
  }

  const payload: any = { ...body };

  const { newPassword, oldPassword, ...other } = payload;

  // ✅ Verify old password
  if (newPassword && oldPassword) {
    const isMatchOldPassword = await passwordHelper.verifyPassword(
      oldPassword,
      isExistUser.password,
    );

    if (!isMatchOldPassword) {
      throw ApiErrors.BadRequest(
        "Your old password is incorrect. Please try again.",
      );
    }

    const hashedPassword =
      await passwordHelper.convertHashPassword(newPassword);
    other.password = hashedPassword;
  }

  const updatedUser = await prisma.user.update({
    data: other,
    where: { id },
  });

  const { password, ...safeUser } = updatedUser;
  return safeUser;
};

const deleteUser = async (req: Request) => {
  const user = await requireAuth();
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");

  if (!id) {
    throw ApiErrors.BadRequest("User id is required");
  }

  if (user.id === id) {
    throw ApiErrors.BadRequest("You cannot delete your own account");
  }

  if (user.role !== "superAdmin") {
    throw ApiErrors.Forbidden("Only super admin can delete user accounts");
  }

  const isExistUser = await prisma.user.findUnique({
    where: {
      id,
    },
  });

  if (!isExistUser) {
    throw ApiErrors.NotFound("user not found");
  }

  await prisma.user.delete({ where: { id } });
};

export const UserService = {
  createUser,
  getAllUser,
  deleteUser,
  updateLoggedInUser,
  getLoggedInUser,
};
