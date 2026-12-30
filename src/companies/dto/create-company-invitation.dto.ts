import { IsEmail, IsIn, MaxLength } from 'class-validator';

export class CreateCompanyInvitationDto {
  @IsEmail({}, { message: 'validation.email' })
  @MaxLength(191, { message: 'validation.email' })
  email!: string;

  @IsIn(['ADMIN', 'MANAGER', 'MEMBER'], { message: 'validation.invitationRole' })
  role!: 'ADMIN' | 'MANAGER' | 'MEMBER';
}
