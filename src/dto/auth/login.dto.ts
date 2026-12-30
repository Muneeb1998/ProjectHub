import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';

export class LoginDto {
  @IsEmail({}, { message: 'validation.email' })
  @MaxLength(191, { message: 'validation.email' })
  email!: string;

  @IsString({ message: 'validation.password' })
  @MinLength(1, { message: 'validation.password' })
  @MaxLength(128, { message: 'validation.password' })
  password!: string;
}
