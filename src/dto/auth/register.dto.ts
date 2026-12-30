import { IsIn, IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { LoginDto } from './login.dto.js';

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
