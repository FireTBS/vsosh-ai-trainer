// Весь банк вопросов Академии: написанные вручную + сгенерированные (грузится лениво, отдельным чанком).
import type { Question } from '../../lib/academy'
import { Q_PY } from './q_py'
import { Q_NP } from './q_np'
import { Q_PD } from './q_pd'
import { Q_ML } from './q_ml'
import { Q_VAL } from './q_val'
import { Q_PREP } from './q_prep'
import { Q_LIN } from './q_lin'
import { Q_TREES } from './q_trees'
import { Q_UNSUP } from './q_unsup'
import { Q_DL } from './q_dl'
import { Q_NLP } from './q_nlp'
import { Q_MATH } from './q_math'
import { Q_ALGO } from './q_algo'
import { Q_BUGS } from './q_bugs'
import { Q_DEEP } from './q_deep'
import { Q_DEEP2 } from './q_deep2'
import { generated } from './gen'
import { OPT_WHY } from './opt_why'

export const HAND: Question[] = ([...Q_PY, ...Q_NP, ...Q_PD, ...Q_ML, ...Q_VAL, ...Q_PREP, ...Q_LIN, ...Q_TREES, ...Q_UNSUP, ...Q_DL, ...Q_NLP, ...Q_MATH, ...Q_ALGO, ...Q_BUGS, ...Q_DEEP, ...Q_DEEP2] as Question[]).map((q) => (OPT_WHY[q.id] ? { ...q, optWhy: OPT_WHY[q.id] } : q))
export const ALL_QUESTIONS: Question[] = [...HAND, ...generated()]
