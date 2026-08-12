import { ArrayNotEmpty, IsArray, IsMongoId } from 'class-validator';

/** FR-R5 — the pledged donors who actually donated. */
export class FulfilRequestDto {
  @IsArray()
  @ArrayNotEmpty({ message: 'Select at least one donor who donated' })
  @IsMongoId({ each: true })
  donatedDonorIds: string[];
}
