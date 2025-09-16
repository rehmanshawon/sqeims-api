import { ApiProperty } from "@nestjs/swagger";
import { UserDto } from "../../users/dto/user.dto";
import UserEntity from "../../users/entities/user.entity";

import { TokenPayloadDto } from "./TokenPayloadDto";
import { PermissionAction, PermissionPossession, PermissionResource } from "src/modules/role/entities/permission.entity";

class Permission {
  resource: PermissionResource;
  action: PermissionAction;
  possession: PermissionPossession;
}
export class LoginUserDto extends UserDto {
  permissions: Permission[]
}
export class LoginPayloadDto {
  @ApiProperty({ type: UserEntity })
  user: LoginUserDto; //UserEntity

  @ApiProperty({ type: TokenPayloadDto })
  token: TokenPayloadDto;

  constructor(user: UserEntity, token: TokenPayloadDto) {
    const theUser = new LoginUserDto(),
    permissions: Permission[] = [];
    Object.assign(theUser, user);
    theUser["roles"] = user.roles.map((Role) => {
      Role.permissions.forEach((Perm) => {
        const { resource, action, possession } = Perm;
        permissions.push({
          resource, action, possession
        })
      });
      return Role.title;
    });
    theUser.permissions = permissions;
    theUser["roleIds"] = user.roles.map((item) => {
      return item.id;
    });

    this.user = theUser;
    this.token = token;
  }
}
