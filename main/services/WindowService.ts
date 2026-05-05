import { BrowserWindow } from "electron";

export class WindowService {
  public static focusWindowByPort(port: number): Promise<void> {
    return new Promise(async (resolve, reject) => {
      const mainWindow = BrowserWindow.getAllWindows()[0]
      if (mainWindow) {
        mainWindow.webContents.executeJavaScript(`
          (function() {
            const iframe = document.querySelector('iframe[src^="http://localhost:${port}"]')
            if (iframe) {
              iframe.focus()
            }
          })()
        `)
        resolve()
      } else {
        console.log('Main window not found', port);
        reject(new Error('Main window not found'))
      }
    })
  }
}