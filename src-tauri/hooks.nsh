!macro NSIS_HOOK_POSTINSTALL
  CreateShortCut "$DESKTOP\Dark Souls 2 Randomizer Tracker.lnk" "$INSTDIR\Dark Souls 2 Randomizer Tracker.exe"
!macroend

!macro NSIS_HOOK_POSTUNINSTALL
  Delete "$DESKTOP\Dark Souls 2 Randomizer Tracker.lnk"
!macroend
