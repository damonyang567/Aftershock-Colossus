import {eastApartments,quarter} from './residences.mjs';
import {facilities} from './facilities.mjs';
import {faculties} from './faculties.mjs';
import {library,history} from './academics.mjs';
import {chapel} from './chapel.mjs';
import {precinct} from './gateways.mjs';
import {stadium,refectory} from './venues.mjs';

export function signature(m,f,sign){
  if(['487','274','269','350','302','503'].includes(f.id))return faculties(m,f,sign);
  if(['216','210','583','275','301'].includes(f.id))return facilities(m,f,sign);
  if(f.id==='EG')return quarter(m,f,sign);
  if(f.id==='161'||f.id==='162')return eastApartments(m,f,sign);
  if(f.collar)return precinct(m,f,sign);
  if(f.id==='492')return chapel(m,f,sign);
  if(f.id==='335')return library(m,f,sign);
  if(['333','334'].includes(f.id))return history(m,f,sign);
  if(f.id==='369')return stadium(m,f,sign);
  if(f.id==='359'||f.id==='109')return refectory(m,f,sign);
}
