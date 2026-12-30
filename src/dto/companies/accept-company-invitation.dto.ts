import { IsString, Matches } from 'class-validator';

export class AcceptCompanyInvitationDto {
  @IsString({ message: 'validation.token' })
  @Matches(/^[a-f0-9]{64}$/, { message: 'validation.token' })
  token!: string;
}
