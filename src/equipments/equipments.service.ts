import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, type Equipment } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type {
  CreateEquipmentDto,
  QueryEquipmentsDto,
  UpdateEquipmentDto,
} from './schemas/equipment.schema.js';

@Injectable()
export class EquipmentsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll({ category, type, status, page, limit }: QueryEquipmentsDto) {
    const resolvedType = category ?? type;
    const where: Prisma.EquipmentWhereInput = {
      ...(resolvedType ? { type: resolvedType } : {}),
      ...(status ? { status } : {}),
    };

    return this.prisma.$transaction(async (tx) => {
      const total = await tx.equipment.count({ where });
      const totalPages = Math.ceil(total / limit);
      const data =
        page > totalPages
          ? []
          : await tx.equipment.findMany({
              where,
              skip: (page - 1) * limit,
              take: limit,
              orderBy: { id: 'asc' },
            });

      return {
        data: data.map((item) => this.toResponse(item)),
        meta: { page, limit, total, totalPages },
      };
    });
  }

  async search(keyword: string) {
    const needle = keyword.toLowerCase();
    const rows = await this.prisma.$queryRaw<Equipment[]>`
      SELECT id, name, type, status, pricePerDay, year, assetCode, stock, createdAt
      FROM equipments
      WHERE LOCATE(
        CAST(${needle} AS BINARY),
        CAST(LOWER(name) AS BINARY)
      ) > 0
      ORDER BY id ASC
    `;
    return rows.map((item) => this.toResponse(item));
  }

  async findOne(id: number) {
    const item = await this.prisma.equipment.findUnique({ where: { id } });
    if (!item) throw new NotFoundException(`ไม่พบอุปกรณ์รหัส ${id}`);
    return this.toResponse(item);
  }

  async create(data: CreateEquipmentDto) {
    try {
      const created = await this.prisma.equipment.create({
        data: {
          ...data,
          name: data.name.trim(),
        },
      });
      return this.toResponse(created);
    } catch (error) {
      throw this.toHttpError(error);
    }
  }

  async update(id: number, data: UpdateEquipmentDto) {
    try {
      const updated = await this.prisma.$transaction(async (tx) => {
        const current = await tx.equipment.findUnique({ where: { id } });
        if (!current) {
          throw new NotFoundException(`ไม่พบอุปกรณ์รหัส ${id}`);
        }

        const nextStatus = data.status ?? current.status;
        const nextPricePerDay =
          data.pricePerDay !== undefined
            ? data.pricePerDay
            : current.pricePerDay.toNumber();

        if (nextStatus === 'repair' && nextPricePerDay !== 0) {
          throw new BadRequestException({
            statusCode: 400,
            message: "หาก status เป็น 'repair' ค่า pricePerDay ต้องเป็น 0 เท่านั้น",
            errors: [
              {
                field: 'pricePerDay',
                message: "หาก status เป็น 'repair' ค่า pricePerDay ต้องเป็น 0 เท่านั้น",
              },
            ],
          });
        }

        const isBorrowing =
          current.status !== 'borrowed' && nextStatus === 'borrowed';

        if (isBorrowing) {
          if (current.stock <= 0) {
            throw new BadRequestException({
              statusCode: 400,
              message: 'ไม่สามารถยืมอุปกรณ์ได้ เนื่องจากจำนวนคงเหลือ (stock) เป็น 0',
              errors: [
                {
                  field: 'stock',
                  message: 'ไม่สามารถยืมอุปกรณ์ได้ เนื่องจากจำนวนคงเหลือ (stock) เป็น 0',
                },
              ],
            });
          }

          const updatedStock = await tx.equipment.updateMany({
            where: { id, stock: { gt: 0 } },
            data: {
              ...data,
              ...(data.name !== undefined ? { name: data.name.trim() } : {}),
              status: 'borrowed',
              stock: { decrement: 1 },
            },
          });

          if (updatedStock.count === 0) {
            throw new BadRequestException({
              statusCode: 400,
              message: 'ไม่สามารถยืมอุปกรณ์ได้ เนื่องจากจำนวนคงเหลือ (stock) เป็น 0',
              errors: [
                {
                  field: 'stock',
                  message: 'ไม่สามารถยืมอุปกรณ์ได้ เนื่องจากจำนวนคงเหลือ (stock) เป็น 0',
                },
              ],
            });
          }

          const fresh = await tx.equipment.findUnique({ where: { id } });
          if (!fresh) {
            throw new NotFoundException(`ไม่พบอุปกรณ์รหัส ${id}`);
          }
          return fresh;
        }

        return tx.equipment.update({
          where: { id },
          data: {
            ...data,
            ...(data.name !== undefined ? { name: data.name.trim() } : {}),
          },
        });
      });

      return this.toResponse(updated);
    } catch (error) {
      throw this.toHttpError(error, id);
    }
  }

  async remove(id: number): Promise<void> {
    try {
      await this.prisma.equipment.delete({ where: { id } });
    } catch (error) {
      throw this.toHttpError(error, id);
    }
  }

  private toResponse(item: Equipment) {
    return {
      ...item,
      pricePerDay: item.pricePerDay.toNumber(),
    };
  }

  private toHttpError(error: unknown, id?: number): unknown {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError)) {
      return error;
    }

    if (error.code === 'P2025' && id !== undefined) {
      return new NotFoundException(`ไม่พบอุปกรณ์รหัส ${id}`);
    }

    if (error.code === 'P2002') {
      return new ConflictException({
        statusCode: 409,
        message: 'ข้อมูลซ้ำกับรายการที่มีอยู่แล้ว',
        errors: [{ field: 'assetCode', message: 'assetCode นี้ถูกใช้ไปแล้ว' }],
      });
    }

    if (error.code === 'P2000') {
      const details = error.meta?.driverAdapterError as
        | { cause?: { column?: string } }
        | undefined;
      const column = details?.cause?.column ?? error.meta?.column_name;
      return new BadRequestException({
        statusCode: 400,
        message: 'ข้อมูลที่ส่งมาไม่ถูกต้อง',
        errors: [
          {
            field: typeof column === 'string' ? column : 'body',
            message: 'ข้อความยาวเกินขนาดที่ฐานข้อมูลรับได้',
          },
        ],
      });
    }

    return error;
  }
}