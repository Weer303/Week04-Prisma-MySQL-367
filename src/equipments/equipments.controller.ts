import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe.js';
import { EquipmentsService } from './equipments.service.js';
import {
  CreateEquipmentSchema,
  EquipmentIdSchema,
  QueryEquipmentsSchema,
  SearchEquipmentsSchema,
  UpdateEquipmentSchema,
  type CreateEquipmentDto,
  type EquipmentIdDto,
  type QueryEquipmentsDto,
  type SearchEquipmentsDto,
  type UpdateEquipmentDto,
} from './schemas/equipment.schema.js';

@Controller('v1/equipments')
export class EquipmentsController {
  constructor(private readonly equipmentsService: EquipmentsService) {}

  @Get()
  findAll(
    @Query(new ZodValidationPipe(QueryEquipmentsSchema))
    query: QueryEquipmentsDto,
  ) {
    return this.equipmentsService.findAll(query);
  }

  @Get('search')
  async search(
    @Query(new ZodValidationPipe(SearchEquipmentsSchema))
    query: SearchEquipmentsDto,
  ) {
    return { data: await this.equipmentsService.search(query.q) };
  }

  @Get(':id')
  findOne(
    @Param(new ZodValidationPipe(EquipmentIdSchema)) { id }: EquipmentIdDto,
  ) {
    return this.equipmentsService.findOne(id);
  }

  @Post()
  create(
    @Body(new ZodValidationPipe(CreateEquipmentSchema))
    dto: CreateEquipmentDto,
  ) {
    return this.equipmentsService.create(dto);
  }

  @Patch(':id')
  update(
    @Param(new ZodValidationPipe(EquipmentIdSchema)) { id }: EquipmentIdDto,
    @Body(new ZodValidationPipe(UpdateEquipmentSchema))
    dto: UpdateEquipmentDto,
  ) {
    return this.equipmentsService.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(
    @Param(new ZodValidationPipe(EquipmentIdSchema)) { id }: EquipmentIdDto,
  ): Promise<void> {
    await this.equipmentsService.remove(id);
  }
}