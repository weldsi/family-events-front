export type BudgetSummary = {
  categories: Array<{
    id: string;
    name: string;
    plannedAmount: string;
    spentAmount: string;
  }>;
  uncategorized: { spentAmount: string };
  totals: { planned: string; spent: string; paid: string };
};

export type BudgetCategoryRow = {
  id: string;
  name: string;
  plannedAmount: string;
};

export type ExpenseRow = {
  id: string;
  eventId: string;
  categoryId: string | null;
  bookingId: string | null;
  categoryName: string | null;
  amount: string;
  note: string | null;
  occurredAt: string;
  isPaid: boolean;
  paidAt: string | null;
};
