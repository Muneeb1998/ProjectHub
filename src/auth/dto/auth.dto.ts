import { IsEmail, IsIn, IsString, Matches, MaxLength, MinLength } from 'class-validator';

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
