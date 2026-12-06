import { Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Item } from '../../models/item.model';

@Component({
  selector:'app-item-card',
  standalone:true,
  imports:[RouterLink],
  templateUrl:'./item-card.html',
  styleUrl:'./item-card.css'
})
export class ItemCardComponent {
  @Input({required:true}) item!: Item;

  handleImageError(
  event: Event
): void {

  const image =
    event.target as HTMLImageElement;

  image.style.display = 'none';

  const imageWrapper =
    image.parentElement;

  const placeholder =
    imageWrapper?.querySelector(
      '.image-placeholder'
    ) as HTMLElement | null;

  if (placeholder) {
    placeholder.classList.remove(
      'image-placeholder-hidden'
    );
  }
}
}
