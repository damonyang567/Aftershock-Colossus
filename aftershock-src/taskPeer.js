import {calculateCuts} from './solid/dispatch.js';
import {transferCuts} from './solid/sliceBank.js';
self.onmessage=e=>{
 const {parcel,generation,input}=e.data;
 let result=null;
 try{result=calculateCuts(input);}catch{}
 postMessage({generation,parcel,result},transferCuts(result));
};
