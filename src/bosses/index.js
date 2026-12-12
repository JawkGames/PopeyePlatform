// Boss id'si → sınıfı. Yeni boss eklersen buraya da yaz.
import { KesiciBoss } from './KesiciBoss.js';
import { TasBoss } from './TasBoss.js';
import { ElektrikBoss } from './ElektrikBoss.js';
import { BuzBoss } from './BuzBoss.js';
import { AtesBoss } from './AtesBoss.js';
import { BombaBoss } from './BombaBoss.js';
import { DoktorMachine, DoktorCapsule } from './DoktorBoss.js';

export const BOSS_CLASSES = {
    kesici: KesiciBoss,
    tas: TasBoss,
    elektrik: ElektrikBoss,
    buz: BuzBoss,
    ates: AtesBoss,
    bomba: BombaBoss,
    doktor1: DoktorMachine,
    doktor2: DoktorCapsule
};
