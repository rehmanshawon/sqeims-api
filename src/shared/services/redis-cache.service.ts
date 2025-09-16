import { Inject, Injectable } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class RedisCacheService implements OnModuleInit {
  constructor(
    private readonly config: ConfigService,
    @Inject(CACHE_MANAGER) private readonly cache: Cache
  ) { }

  async onModuleInit() {
    await this.set('hello', 'world');
    await this.set('name', 'redis');
    console.log(`Redis initialized with name :: [${await this.get('name')}], say hello to [${await this.get('hello')}]`);
  }

  async get(key: any): Promise<any> {
    return await this.cache.get(`${this.config.get('ENVIRONMENT')}:${key}`);
  }

  async set(key: any, value: any, ttl = 7200) {
    await this.cache.set(`${this.config.get('ENVIRONMENT')}:${key}`, value, {ttl:ttl});
  }

  async reset() {
    await this.cache.reset();
  }

  async del(key: any) {
    await this.cache.del(`${this.config.get('ENVIRONMENT')}:${key}`);
  }
}
