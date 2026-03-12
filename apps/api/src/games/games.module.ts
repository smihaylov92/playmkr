import { Module } from '@nestjs/common';
import { GamesController } from './games.controller';
import { GamesService } from './games.service';
import { GamesRepository } from './games.repository';
import { VenuesModule } from '../venues/venues.module';
import { CommunitiesModule } from '../communities/communities.module';

@Module({
  imports: [VenuesModule, CommunitiesModule],
  controllers: [GamesController],
  providers: [GamesService, GamesRepository],
  exports: [GamesService],
})
export class GamesModule {}
