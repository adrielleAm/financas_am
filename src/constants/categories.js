import { HomeIcon, Utensils, Car, Film, Heart, MoreHorizontal } from "lucide-react";

export const CATEGORIES = [
  { id: "moradia", label: "Moradia", icon: HomeIcon, color: "primary" },
  { id: "alimentacao", label: "Alimentação", icon: Utensils, color: "secondary" },
  { id: "transporte", label: "Transporte", icon: Car, color: "warning" },
  { id: "lazer", label: "Lazer", icon: Film, color: "danger" },
  { id: "saude", label: "Saúde", icon: Heart, color: "success" },
  { id: "outros", label: "Outros", icon: MoreHorizontal, color: "text2" },
];
export const catById = (id) => CATEGORIES.find((c) => c.id === id) || CATEGORIES[5];