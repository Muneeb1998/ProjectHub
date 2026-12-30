import { ArrayUnique, IsArray, IsString, MaxLength } from 'class-validator';

export class UpdateRolePermissionsDto {
  @IsArray({ message: 'validation.permissionKeys' })
  @ArrayUnique({ message: 'validation.permissionKeys' })
  @IsString({ each: true, message: 'validation.permissionKeys' })
  @MaxLength(100, { each: true, message: 'validation.permissionKeys' })
  permissionKeys!: string[];
}
