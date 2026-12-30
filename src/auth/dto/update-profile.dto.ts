import { IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class UpdateProfileDto {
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
}
