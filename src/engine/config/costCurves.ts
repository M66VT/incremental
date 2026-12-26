import type { CostItem, CropId, GoodId } from '../types';

// Clean deterministic cost curve generators
export function genLinearCropCosts(
  count: number,
  cropId: CropId,
  base: number,
  linearStep: number,
  quadStep: number,
): CostItem[][] {
  const out: CostItem[][] = [];
  for (let i = 0; i < count; i++) {
    const raw = Math.round(base + i * linearStep + i * i * quadStep);
    const prev = i > 0 ? out[i - 1][0].amount : 0;
    const amount = Math.max(prev + 1, raw);
    out.push([{ kind: 'crop', id: cropId, amount }]);
  }
  return out;
}

export function genExpInts(count: number, base: number, ratio: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < count; i++) {
    const raw = Math.round(base * Math.pow(ratio, i));
    const prev = i > 0 ? out[i - 1] : 0;
    out.push(Math.max(prev + 1, raw));
  }
  return out;
}

export function genBenchCosts(
  count: number,
  baseCoins: number,
  coinRatio: number,
  cropStartLevel: number,
  crops: CropId[],
  baseCropAmt: number,
  cropRatio: number,
): CostItem[][] {
  const out: CostItem[][] = [];
  for (let i = 0; i < count; i++) {
    const coins = Math.max(1, Math.round(baseCoins * Math.pow(coinRatio, i)));
    const items: CostItem[] = [{ kind: 'coins', amount: coins }];
    if (i >= cropStartLevel && crops.length > 0) {
      const span = Math.max(1, count - cropStartLevel);
      const cropIdx = Math.min(
        crops.length - 1,
        Math.floor(((i - cropStartLevel) / span) * crops.length),
      );
      const localStep = (i - cropStartLevel) % Math.max(1, Math.ceil(span / crops.length));
      const amount = Math.max(5, Math.round(baseCropAmt * Math.pow(cropRatio, localStep)));
      items.push({ kind: 'crop', id: crops[cropIdx], amount });
    }
    out.push(items);
  }
  return out;
}

export function genWorkshopGoodsCosts(
  count: number,
  goods: GoodId[],
  baseAmt: number,
  ratio: number,
): CostItem[][] {
  const out: CostItem[][] = [];
  const perTier = Math.max(1, Math.ceil(count / goods.length));
  for (let i = 0; i < count; i++) {
    const gIdx = Math.min(goods.length - 1, Math.floor(i / perTier));
    const step = i % perTier;
    const amount = Math.max(1, Math.round(baseAmt * Math.pow(ratio, step)));
    out.push([{ kind: 'good', id: goods[gIdx], amount }]);
  }
  return out;
}
