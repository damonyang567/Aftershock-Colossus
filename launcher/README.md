# Windows offline launcher

The ZIP includes a compiled [Aftershock.exe](../Aftershock.exe) built from the C# files in this directory. Extract the full ZIP, then start the executable. It opens the South Campus by default. The game remains in the browser, and closing the launcher stops the local server.

## Player requirements

Windows 10 or 11 with its built-in [.NET Framework 4.x](https://learn.microsoft.com/en-us/dotnet/framework/install/on-windows-and-server) and a WebGPU-capable Chrome or Edge installation. The launcher needs no installer, Node.js, package manager, administrator privileges or network download. This community build is unsigned. Follow your computer's application policies.

| Entry point | Map |
| --- | --- |
| `Aftershock.exe` or `Play.bat` | SYSU South Campus |
| `Play Meridian.bat` or `Play Aftershock.bat` | Meridian |
| `Aftershock.exe --twin` | Twin Spires |

The launcher displays its actual address and offers buttons to open the game and copy its URL. Leave it open or minimized during play. Launching a different map from the same folder reuses the running launcher. Another extracted copy can run on its own port.

## Implementation

- `Aftershock.cs` selects the map and opens installed Chrome or Edge, falling back to the default browser. It uses local Windows synchronization objects to handle repeated launches of the same copy.
- `GameWindow.cs` owns the status window. Closing the window releases the server. The launcher creates no background service, startup entry or scheduled task.
- `LocalGame.cs` serves indexed game assets on `127.0.0.1` only. It tries ports 8736 through 8745, then asks Windows for a free port. It supports HTTP GET and HEAD requests. It has no upload or administrative endpoints.
- `Pack.cs` creates an icon from the game's HUD mark and a resource list for the build. The list is embedded in the executable. The game files, including both WAV cues, stay in their original folders.
- `--server-only` is for tests with redirected standard streams. The launcher writes one local URL to stdout and stops when stdin receives a line or closes. It displays no window and starts no browser in this mode.

## Rebuild from source

Use a clean checkout on Windows with the .NET Framework C# compiler. From the repository root, run

```bat
launcher\Build.bat
```

The build writes intermediates to `launcher/obj/` and produces `Aftershock.exe` at the repository root. Rebuild if you change the set of served resources. Editing an existing game script does not require recompiling the launcher. The legacy Node.js development server and test suites remain independent.

The new launcher code is covered by the [project's MIT license](../LICENSE.md). The credit and permission terms for game content are unchanged.
