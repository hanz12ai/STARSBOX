import { Component } from '@angular/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import { IonApp, IonRouterOutlet } from '@ionic/angular/standalone';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  imports: [IonApp, IonRouterOutlet],
})
export class AppComponent {
  constructor() {
    // Set status bar to complement the green header
    this.setStatusBar();
  }

  private async setStatusBar() {
    try {
      await StatusBar.setBackgroundColor({ color: '#69b59d' });
      await StatusBar.setStyle({ style: Style.Light });
    } catch (e) {
      // Running in web: StatusBar plugin not available
    }
  }
}
