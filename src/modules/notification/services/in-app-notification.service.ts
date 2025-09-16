import {
  ForbiddenException,
  forwardRef,
  Inject,
  Injectable,
} from "@nestjs/common";

import { InjectRepository } from "@nestjs/typeorm";
import {
  FilterOperator,
  paginate,
  Paginated,
  PaginateQuery,
} from "nestjs-paginate";
import { Repository } from "typeorm";
import { v4 as uuidv4 } from "uuid";
import InAppNotificationEntity from "../entities/in-app-notification.entity";
import { InAppNotificationDto } from "../dto/in-app-notification.dto";
import { EventEmitter2 } from "@nestjs/event-emitter";
import { NOTIFICATION } from "../constants/in-app-notification.constants";
import { UserDto } from "src/modules/users/dto/user.dto";
import { AuthService } from "src/modules/auth/services/auth.service";

@Injectable()
export class InAppNotificationService {
  constructor(
    @InjectRepository(InAppNotificationEntity)
    private readonly notificationRepository: Repository<InAppNotificationEntity>,
    @Inject(forwardRef(() => AuthService))
    private readonly authService: AuthService,
    private eventEmitter: EventEmitter2,
  ) {}

  public findAll(query: PaginateQuery, user: UserDto): Promise<Paginated<InAppNotificationEntity>> {
    if(!query.filter){query.filter={}}
    query.filter["receiver"] = String(user.id);
    query.select = ['createdAt', 'updatedAt'];
    return paginate(query, this.notificationRepository, {
      relations: {
        receiver: true,
      },
      sortableColumns: ["id"],
      //nullSort: 'last',
      searchableColumns: [
        "id",
        "title",
        "description",
        "receiver",
      ],
      defaultSortBy: [["id", "DESC"]],
      filterableColumns: {
        isRead: [FilterOperator.EQ],
        receiver: [FilterOperator.EQ],
      },
    });
  }

   /**
   * Creates a new in-app notification.
   * @param dto - An object containing the title and description 
   *  of the notification.
   * @returns The created notification object with 
   *  the generated UUID, title, and description.
   */
  async create(dto: InAppNotificationDto, user: UserDto) {
    const receiver = await this.authService.getAnyUserById(user.id);
    const notification = await this.notificationRepository.save({
      uuid: uuidv4(),
      title: dto.title,
      description: dto.description,
      createdAt: new Date(),
      updatedAt: new Date(),
      receiver
    });
    this.eventEmitter.emit(NOTIFICATION, { userId: user.id });
    return notification;
  }

  /**
   * Updates the isRead property of a notification with the 
   * given id to true and emits a notification event.
   * @param id - The ID of the notification to be updated.
   * @returns The updated notification object with the 
   * isRead property set to true.
   */
  async update(uuid: string, user: UserDto) {
    const receiver = await this.authService.getUserById(user.id);
    if(uuid==='all') {
      const updated = await this.notificationRepository
      .createQueryBuilder('notification')
      .update(InAppNotificationEntity)
      .set({ isRead: true, updatedAt: new Date(), })
      .where("receiverId = :userId", { userId: user.id })
      .execute();
      this.eventEmitter.emit(NOTIFICATION, { userId: user.id });
      return updated;
    } else {
      const notification = await this.notificationRepository.findOne({where:{uuid:uuid}, relations:['receiver']})
  
      if(receiver?.id !== notification?.receiver?.id) {
        throw new ForbiddenException();
      }
      notification.isRead = true;
      const updated = await this.notificationRepository.save(notification);
      this.eventEmitter.emit(NOTIFICATION, { userId: user.id });
      return updated;
    }
  }
}
