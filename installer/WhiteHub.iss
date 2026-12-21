#ifndef ProductVersion
#define ProductVersion "1.1.0.0"
#endif
#ifndef SourceDir
#error "SourceDir must be supplied by build-win.ps1"
#endif
#ifndef OutputFolder
#define OutputFolder "."
#endif

[Setup]
AppId={{F1DC6757-3B4D-44E3-908B-B0F5510665B2}
AppName=WhiteHub
AppVersion={#ProductVersion}
AppPublisher=WhiteHub
AppPublisherURL=https://github.com/manypon/whitehub
AppSupportURL=https://github.com/manypon/whitehub/issues
AppUpdatesURL=https://github.com/manypon/whitehub/releases
DefaultDirName={localappdata}\Programs\WhiteHub
DefaultGroupName=WhiteHub
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
OutputDir={#OutputFolder}
OutputBaseFilename=WhiteHub-{#ProductVersion}-Setup-x64
VersionInfoVersion={#ProductVersion}
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
UninstallDisplayIcon={app}\WhiteHub.exe
CloseApplications=yes
RestartApplications=no

[Languages]
Name: "russian"; MessagesFile: "compiler:Languages\Russian.isl"

[Tasks]
Name: "desktopicon"; Description: "Создать ярлык на рабочем столе"; GroupDescription: "Ярлыки"; Flags: unchecked

[Files]
Source: "{#SourceDir}\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{autoprograms}\WhiteHub"; Filename: "{app}\WhiteHub.exe"
Name: "{autodesktop}\WhiteHub"; Filename: "{app}\WhiteHub.exe"; Tasks: desktopicon

[Run]
Filename: "{app}\WhiteHub.exe"; Description: "Запустить WhiteHub"; Flags: nowait postinstall skipifsilent
