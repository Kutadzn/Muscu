/**
 * La section Nutrition est typée à part (tsconfig.nutrition.json : reprise telle
 * quelle de MacroTrack, avec ses propres options de compilation). Le projet
 * principal ne voit que son point d'entrée, déclaré ici ; Vite résout l'alias.
 */
declare module '@nutrition/entry' {
  import type { ComponentType } from 'react';
  const NutritionSection: ComponentType;
  export default NutritionSection;
}
