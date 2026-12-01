// Runs before the page is drawn, so nothing blinks.
// If you already entered my universe in this tab, skip the title screen.
document.documentElement.classList.add('js');
try {
    if (sessionStorage.getItem('gilamby-entered')) document.documentElement.classList.add('entered');
} catch (e) {
    // private mode without storage: just show the title screen
}
