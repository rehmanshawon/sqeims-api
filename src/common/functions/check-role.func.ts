import PermissionEntity, {
  PermissionAction,
  PermissionResource,
} from "src/modules/role/entities/permission.entity";

export const isSupperUser = (permissions: PermissionEntity[]): boolean => {
  return Boolean(
    permissions.find(
      (permission) =>
        permission.resource === PermissionResource.PERMISSION &&
        permission.action === PermissionAction.CREATE,
    ),
  );
};

/* isSuperAdmin be define only when The logged in user have the permission to create department */

export const isSupperAdmin = (permissions: PermissionEntity[]): boolean => {
  return Boolean(
    permissions.find(
      (permission) =>
        permission.resource === PermissionResource.DEPARTMENT &&
        permission.action === PermissionAction.CREATE,
    ),
  );
};

export const isAdmin = (permissions: PermissionEntity[]): boolean => {
  const isDepartmentAccess = isSupperAdmin(permissions);
  if (isDepartmentAccess) {
    return false;
  }
  return Boolean(
    permissions.find(
      (permission) =>
        permission.resource === PermissionResource.USER &&
        permission.action === PermissionAction.CREATE,
    ),
  );
};

export const isUser = (permissions: PermissionEntity[]): boolean => {
  const isUserAccess = isAdmin(permissions);
  if (isUserAccess) {
    return false;
  }
  return true;
};
