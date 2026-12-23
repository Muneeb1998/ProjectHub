import { IsEmail, IsIn, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class LoginDto {
  @IsEmail({}, { message: 'validation.email' })
  @MaxLength(191, { message: 'validation.email' })
  email!: string;

  @IsString({ message: 'validation.password' })
  @MinLength(1, { message: 'validation.password' })
  @MaxLength(128, { message: 'validation.password' })
  password!: string;
}

export class RegisterDto extends LoginDto {
  @IsString({ message: 'validation.firstName' })
  @MinLength(1, { message: 'validation.firstName' })
  @MaxLength(100, { message: 'validation.firstName' })
  @Matches(/\S/, { message: 'validation.firstName' })
  firstName!: string;

  @IsString({ message: 'validation.lastName' })
  @MinLength(1, { message: 'validation.lastName' })
  @MaxLength(100, { message: 'validation.lastName' })
  @Matches(/\S/, { message: 'validation.lastName' })
  lastName!: string;

  @MinLength(12, { message: 'validation.passwordLength' })
  declare password: string;

  @IsIn(['de', 'en'], { message: 'validation.language' })
  language!: 'de' | 'en';

  @IsIn(['system', 'light', 'dark'], { message: 'validation.theme' })
  theme!: 'system' | 'light' | 'dark';
}

export class TokenDto {
  @IsString({ message: 'validation.token' })
  @Matches(/^[a-f0-9]{64}$/, { message: 'validation.token' })
  token!: string;
}

export class EmailDto {
  @IsEmail({}, { message: 'validation.email' })
  @MaxLength(191, { message: 'validation.email' })
  email!: string;
}

export class ResetDto extends TokenDto {
  @IsString({ message: 'validation.password' })
  @MinLength(12, { message: 'validation.passwordLength' })
  @MaxLength(128, { message: 'validation.passwordLength' })
  password!: string;
}

export class PreferencesDto {
  @IsIn(['de', 'en'], { message: 'validation.language' })
  language!: 'de' | 'en';

  @IsIn(['system', 'light', 'dark'], { message: 'validation.theme' })
  theme!: 'system' | 'light' | 'dark';
}
