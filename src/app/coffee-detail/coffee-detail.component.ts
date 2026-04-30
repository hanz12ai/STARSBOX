import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonCard, IonCardHeader, IonCardTitle, IonCardSubtitle, IonCardContent,
  IonList, IonItem, IonLabel, IonSelect, IonSelectOption, IonSegment, IonSegmentButton,
  IonButton, IonIcon
} from '@ionic/angular/standalone';

export interface Coffee {
  name: string;
  image: string;
  milkType: 'Classic' | 'Coconut' | 'No Lactose' | 'Almond';
  size: 'Small' | 'Medium' | 'Large';
  sugarLevel: '25%' | '50%' | '75%' | '100%';
  price: number;
  rating?: number;
  reviews?: number;
  desc?: string;
  voucherCode?: string;
}

@Component({
  selector: 'app-coffee-detail',
  templateUrl: './coffee-detail.component.html',
  styleUrls: ['./coffee-detail.component.scss'],
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    IonCard, IonCardHeader, IonCardTitle, IonCardSubtitle, IonCardContent,
    IonList, IonItem, IonLabel, IonSelect, IonSelectOption, IonSegment, IonSegmentButton,
    IonButton, IonIcon
  ]
})
export class CoffeeDetailComponent implements OnInit {
  @Input() coffee?: Coffee;
  @Output() addToCart = new EventEmitter<Coffee>();
  @Output() orderNow = new EventEmitter<Coffee>();

  milkOptions: Coffee['milkType'][] = ['Classic', 'Coconut', 'No Lactose', 'Almond'];
  sizeOptions: Coffee['size'][] = ['Small', 'Medium', 'Large'];
  sugarOptions: Coffee['sugarLevel'][] = ['25%', '50%', '75%', '100%'];

  selectedMilk: Coffee['milkType'] = 'Classic';
  selectedSize: Coffee['size'] = 'Medium';
  selectedSugar: Coffee['sugarLevel'] = '100%';
  voucherCode: string = '';

  constructor() {}

  ngOnInit() {
    if (this.coffee) {
      this.selectedMilk = this.coffee.milkType || 'Classic';
      this.selectedSize = this.coffee.size || 'Medium';
      this.selectedSugar = this.coffee.sugarLevel || '100%';
    }
  }

  onAddToCart() {
    if (!this.coffee) return;
    this.addToCart.emit({
      ...this.coffee,
      milkType: this.selectedMilk,
      size: this.selectedSize,
      sugarLevel: this.selectedSugar,
      voucherCode: this.voucherCode,
    });
  }

  onOrderNow() {
    if (!this.coffee) return;
    this.orderNow.emit({
      ...this.coffee,
      milkType: this.selectedMilk,
      size: this.selectedSize,
      sugarLevel: this.selectedSugar,
      voucherCode: this.voucherCode,
    });
  }
}
