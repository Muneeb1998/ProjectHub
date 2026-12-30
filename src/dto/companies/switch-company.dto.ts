import { IsUUID } from 'class-validator';

export class SwitchCompanyDto {
  @IsUUID('4', { message: 'validation.companyId' })
  companyId!: string;
}
