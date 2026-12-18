#include <windows.h>
#include <shellapi.h>
int WINAPI WinMain(HINSTANCE i,HINSTANCE p,LPSTR c,int n){
 wchar_t path[MAX_PATH];
 const wchar_t *url=L"https://babycrttv.github.io/GTA-Salon/";
 const wchar_t *dirs[]={L"ProgramFiles(x86)",L"ProgramFiles",L"LOCALAPPDATA"};
 for(int j=0;j<3;j++){
 DWORD len=GetEnvironmentVariableW(dirs[j],path,MAX_PATH);
 if(!len||len>MAX_PATH-55)continue;
 lstrcatW(path,L"\\Microsoft\\Edge\\Application\\msedge.exe");
 if(GetFileAttributesW(path)!=INVALID_FILE_ATTRIBUTES && (INT_PTR)ShellExecuteW(NULL,L"open",path,L"--app=https://babycrttv.github.io/GTA-Salon/",NULL,SW_SHOW)>32)return 0;
 }
 return (INT_PTR)ShellExecuteW(NULL,L"open",url,NULL,NULL,SW_SHOW)<=32;
}
