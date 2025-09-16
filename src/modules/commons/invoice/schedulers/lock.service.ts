import { Injectable } from "@nestjs/common";
import { RedisCacheService } from "src/shared/services/redis-cache.service";

@Injectable()
export class LockService {
  constructor(
    private readonly redisCacheService: RedisCacheService,
  ) {}

  async acquireLock(resourceKey: string, candidate: string) {
    try {
      if(await this.redisCacheService.get(resourceKey)){
        throw new Error();
      }
      await this.redisCacheService.set(resourceKey, candidate, 5*60);
      const lock = await this.redisCacheService.get(resourceKey);
      if(lock!==candidate) {
        throw new Error();
      }
      console.debug(`[${resourceKey}] Acquired the lock candidate [${candidate}]`);
      return lock;
    } catch (error) {
      console.debug(`[${resourceKey}] Resource is locked for candidate [${candidate}] `);
      return false;
    }
  }

  async releaseLock(resourceKey: string, candidate: string) {
    console.debug(`[${resourceKey}] Releasing lock with resource candidate [${candidate}]`);

    if (!resourceKey) {
      console.warn('[${resourceKey}] No lockId supplied for releasing lock');
      return;
    }
    const lock = await this.redisCacheService.get(resourceKey);
    if(lock!==candidate) {
      console.warn('[${resourceKey}] You are not permitted to releasing lock');
      return;
    }

    await this.redisCacheService.del(resourceKey);
  }
}
