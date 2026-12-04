export type BasicProductSeed = {
  name: string;
  kcal100: number;
  protein100: number;
  fat100: number;
  carbs100: number;
};

/** Курируемая база простых продуктов — используется для подбора «чем добрать». */
export const BASIC_PRODUCTS: BasicProductSeed[] = [
  { name: "Куриная грудка (варёная)", kcal100: 165, protein100: 31, fat100: 3.6, carbs100: 0 },
  { name: "Куриное бедро (запечённое)", kcal100: 209, protein100: 26, fat100: 11, carbs100: 0 },
  { name: "Индейка, филе", kcal100: 114, protein100: 24, fat100: 1.5, carbs100: 0 },
  { name: "Говядина, фарш 90%", kcal100: 176, protein100: 20, fat100: 10, carbs100: 0 },
  { name: "Лосось", kcal100: 208, protein100: 20, fat100: 13, carbs100: 0 },
  { name: "Скумбрия", kcal100: 205, protein100: 19, fat100: 14, carbs100: 0 },
  { name: "Тунец в собственном соку", kcal100: 116, protein100: 26, fat100: 1, carbs100: 0 },
  { name: "Креветки", kcal100: 99, protein100: 24, fat100: 0.3, carbs100: 0.2 },
  { name: "Печень куриная", kcal100: 140, protein100: 20, fat100: 6, carbs100: 0.8 },
  { name: "Яйцо куриное", kcal100: 143, protein100: 13, fat100: 10, carbs100: 1.1 },
  { name: "Творог 5%", kcal100: 121, protein100: 17, fat100: 5, carbs100: 3 },
  { name: "Творог 2%", kcal100: 103, protein100: 18, fat100: 2, carbs100: 3.3 },
  { name: "Греческий йогурт 10%", kcal100: 97, protein100: 4, fat100: 9, carbs100: 3.5 },
  { name: "Кефир 2.5%", kcal100: 51, protein100: 2.9, fat100: 2.5, carbs100: 4 },
  { name: "Молоко 3.2%", kcal100: 60, protein100: 2.9, fat100: 3.2, carbs100: 4.7 },
  { name: "Сметана 15%", kcal100: 158, protein100: 2.6, fat100: 15, carbs100: 3 },
  { name: "Сыр Российский 50%", kcal100: 364, protein100: 23, fat100: 29, carbs100: 0 },
  { name: "Тофу", kcal100: 76, protein100: 8, fat100: 4.8, carbs100: 1.9 },
  { name: "Рис отварной", kcal100: 116, protein100: 2.2, fat100: 0.5, carbs100: 25 },
  { name: "Гречка отварная", kcal100: 110, protein100: 4.2, fat100: 1.1, carbs100: 21 },
  { name: "Овсянка на воде", kcal100: 88, protein100: 3, fat100: 1.7, carbs100: 15 },
  { name: "Макароны отварные", kcal100: 158, protein100: 5.8, fat100: 0.9, carbs100: 30 },
  { name: "Картофель отварной", kcal100: 82, protein100: 2, fat100: 0.4, carbs100: 17 },
  { name: "Фасоль отварная", kcal100: 127, protein100: 8.7, fat100: 0.5, carbs100: 23 },
  { name: "Чечевица отварная", kcal100: 116, protein100: 9, fat100: 0.4, carbs100: 20 },
  { name: "Хлеб цельнозерновой", kcal100: 247, protein100: 13, fat100: 3.4, carbs100: 41 },
  { name: "Банан", kcal100: 95, protein100: 1.1, fat100: 0.3, carbs100: 22 },
  { name: "Яблоко", kcal100: 52, protein100: 0.3, fat100: 0.2, carbs100: 14 },
  { name: "Апельсин", kcal100: 47, protein100: 0.9, fat100: 0.1, carbs100: 12 },
  { name: "Авокадо", kcal100: 160, protein100: 2, fat100: 15, carbs100: 9 },
  { name: "Огурец", kcal100: 15, protein100: 0.7, fat100: 0.1, carbs100: 3.6 },
  { name: "Помидор", kcal100: 18, protein100: 0.9, fat100: 0.2, carbs100: 3.9 },
  { name: "Брокколи", kcal100: 34, protein100: 2.8, fat100: 0.4, carbs100: 7 },
  { name: "Оливковое масло", kcal100: 884, protein100: 0, fat100: 100, carbs100: 0 },
  { name: "Миндаль", kcal100: 579, protein100: 21, fat100: 50, carbs100: 22 },
  { name: "Грецкий орех", kcal100: 654, protein100: 15, fat100: 65, carbs100: 14 },
  { name: "Тыквенные семечки", kcal100: 559, protein100: 30, fat100: 49, carbs100: 11 },
  { name: "Протеин сывороточный", kcal100: 400, protein100: 80, fat100: 5, carbs100: 8 },
  { name: "Мёд", kcal100: 304, protein100: 0.3, fat100: 0, carbs100: 82 },
  { name: "Хумус", kcal100: 166, protein100: 8, fat100: 10, carbs100: 14 },
];
