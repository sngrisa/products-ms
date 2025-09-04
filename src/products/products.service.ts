import { HttpStatus, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { RpcException } from '@nestjs/microservices';
import { PrismaClient, Product } from '@prisma/client';

import { PaginationDto } from 'src/common';

@Injectable()
export class ProductsService extends PrismaClient implements OnModuleInit {

  private readonly logger = new Logger('ProductsService');

  onModuleInit() {
    this.$connect();
    this.logger.log('Database connected');
  }

  create(createProductDto: CreateProductDto): Promise<Product> {
    try {
      return this.product.create({
        data: createProductDto
      });
    } catch (err: any) {
      throw new RpcException({
        status: HttpStatus.BAD_REQUEST,
        message: err.message
      })
    }
  }

  async findAll(paginationDto: PaginationDto): Promise<Product[] | unknown> {

    try {
      const { page, limit } = paginationDto;

      const totalPages = await this.product.count({ where: { available: true } });
      const lastPage = Math.ceil(totalPages / limit);

      return {
        data: await this.product.findMany({
          skip: (page - 1) * limit,
          take: limit,
          where: {
            available: true
          }
        }),
        meta: {
          total: totalPages,
          page: page,
          lastPage: lastPage,
        }
      }
    } catch (err: any) {
      throw new RpcException({
        status: HttpStatus.BAD_REQUEST,
        message: err.message
      })
    }
  }

  async findOne(id: number): Promise<Product> {

    try {
      const product = await this.product.findFirst({
        where: { id, available: true }
      });

      if (!product) {
        throw new RpcException({
          message: `Product with id #${id} not found`,
          status: HttpStatus.BAD_REQUEST
        });
      }

      return product;


    } catch (err: any) {
      throw new RpcException({
        status: HttpStatus.BAD_REQUEST,
        message: err.message
      })
    }

  }

  async update(id: number, updateProductDto: UpdateProductDto): Promise<Product> {

    try {

      const { id: __, ...data } = updateProductDto;

      await this.findOne(id);

      return this.product.update({
        where: { id },
        data: data,
      });

    } catch (err: any) {
      throw new RpcException({
        status: HttpStatus.BAD_REQUEST,
        message: err.message
      })
    }


  }

  async remove(id: number): Promise<Product> {

    try {

      await this.findOne(id);

      const product = await this.product.update({
        where: { id },
        data: {
          available: false
        }
      });

      return product;

    } catch (err: any) {
      throw new RpcException({
        status: HttpStatus.BAD_REQUEST,
        message: err.message
      })
    }

  }

  async validateProducts(ids: number[]) {

    try {

      ids = Array.from(new Set(ids));

      const products = await this.product.findMany({
        where: {
          id: {
            in: ids
          }
        }
      });

      if (products.length !== ids.length) {
        throw new RpcException({
          message: 'Some products were not found',
          status: HttpStatus.BAD_REQUEST,
        });
      }

      return products;

    } catch (err: any) {
      throw new RpcException({
        status: HttpStatus.BAD_REQUEST,
        message: err.message
      })
    }
  }

}
