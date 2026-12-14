import { equalAmountSums, sumAmounts } from "svgdiagram-ai/kit";

export function aggregateCounts(stages,nodes,edges){
  const stageOf=new Map(nodes.map(node=>[node.id,stages.findIndex(stage=>stage.id===node.stage)])),bays=[edges.filter(edge=>stageOf.get(edge.from)===0),edges.filter(edge=>stageOf.get(edge.from)===1)],total=sumAmounts(bays[0].map(edge=>edge.value));
  if(!Number.isSafeInteger(total))throw new TypeError(`The single cohort total from the first adjacent ledger [${bays[0].map(edge=>edge.value).join(", ")}] must remain a safe integer; the two ledgers are not added together`);
  for(const node of nodes.filter(node=>stageOf.get(node.id)===1)){
    const incoming=bays[0].filter(edge=>edge.to===node.id).map(edge=>edge.value),outgoing=bays[1].filter(edge=>edge.from===node.id).map(edge=>edge.value);
    if(!equalAmountSums(incoming,outgoing))throw new TypeError(`${node.id} must conserve exact supplied incoming [${incoming.join(", ")}] and outgoing [${outgoing.join(", ")}] counts`);
  }
  const totals=new Map(nodes.map(node=>[node.id,sumAmounts((stageOf.get(node.id)===0?bays[0].filter(edge=>edge.from===node.id):edges.filter(edge=>edge.to===node.id)).map(edge=>edge.value))]));
  return{bays,total,totals};
}
