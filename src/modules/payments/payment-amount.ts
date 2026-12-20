// Stripe wants the smallest unit of the currency. BDT has two decimals, so 25,000 BDT is 2,500,000 paisa.
export const toPaisa = (taka: number) => taka * 100;
