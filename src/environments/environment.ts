// This file can be replaced during build by using the `fileReplacements` array.
// `ng build` replaces `environment.ts` with `environment.prod.ts`.
// The list of file replacements can be found in `angular.json`.

export const environment = {
  production: false,
  firebase: {
    apiKey: "AIzaSyB078kNVu7NOobEY3kJGeT3aFn8HubNZW8",
    authDomain: "starsbox-f57d2.firebaseapp.com",
    projectId: "starsbox-f57d2",
    storageBucket: "starsbox-f57d2.firebasestorage.app",
    messagingSenderId: "49354843254",
    appId: "1:49354843254:web:ddc6a590d0c05301552b57",
    measurementId: "G-1Z5DW6QQ6K"
  },
  adminDashboardUrl: '/assets/admin-dashboard/index.html' // 👈 URL for the separate web app
};

/*
 * For easier debugging in development mode, you can import the following file
 * to ignore zone related error stack frames such as `zone.run`, `zoneDelegate.invokeTask`.
 *
 * This import should be commented out in production mode because it will have a negative impact
 * on performance if an error is thrown.
 */
// import 'zone.js/plugins/zone-error';  // Included with Angular CLI.
