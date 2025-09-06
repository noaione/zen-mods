console.log("Zen Unfuck Tab: Script loaded.");

(() => {
    //! Stop multiple execution
    if (window.zenUnfuckTab) {
        console.warn("zenUnfuckTab: Attempted to initialize more than once. Aborting duplicate initialization.");
        try {
            window.zenUnfuckTab.destroy();
        } catch (e) {
            console.error("zenUnfuckTab: Error during destroy of previous instance:", e);
        }
    }


    window.zenUnfuckTab = {
        _zenEmptySpace: null,
        _zenWorkspaceBtn: null,
        _zenNewBtn: null,
        _globalTimeout: null,
        init: function () {
            console.log("Zen Unfuck Tab: Initializing...");
            this.hookUntilReady();
        },
        destroy: function() {
            // Cleanup code here
            console.log("Zen Unfuck Tab: Destroying and cleaning up...");
            if (this._globalTimeout) {
                clearTimeout(this._globalTimeout);
                this._globalTimeout = null;
            }
            // Remove event listeners or observers if any
            if (Array.isArray(this._zenEmptySpace)) {
                this._zenEmptySpace.forEach((el) => {
                    el.removeEventListener('dblclick', this.triggerNewTab);
                });
            }
            if (this._zenWorkspaceBtn) {
                this._zenWorkspaceBtn.removeEventListener('dblclick', this.handleWorkspaceClick);
            }
            this._zenEmptySpace = null;
            this._zenWorkspaceBtn = null;
        },
        hookUntilReady: function () {
            // Logic to hook into Zen Browser's tab system if needed
            this._zenEmptySpace = document.querySelectorAll('.zen-workspace-empty-space');
            this._zenWorkspaceBtn = document.querySelector('#zen-workspaces-button');

            if (this._zenEmptySpace?.length > 0 && this._zenWorkspaceBtn) {
                this.hookSpace();
                console.log("Zen Unfuck Tab: Successfully hooked into Zen Browser's tab system.");
                return;
            }

            // Retry after a delay if elements are not found
            this._globalTimeout = setTimeout(() => {
                this.hookUntilReady();
            }, 100);
        },
        hookSpace: function () {
            console.log("Zen Unfuck Tab: Setting up event listeners.");
            console.log(this._zenEmptySpace, this._zenWorkspaceBtn);
            this._zenEmptySpace.forEach((el) => {
                console.log(el);
                el.addEventListener('dblclick', this.triggerNewTab);
            })
            this._zenWorkspaceBtn.addEventListener('dblclick', this.handleWorkspaceClick);
        },
        triggerNewTab: function (event) {
            BrowserCommands.openTab({ event });
        },
        handleWorkspaceClick: function (event) {
            // Make sure the current target is the area itself, not a child element
            const targetId = event.target?.id;
            const targetTagName = event.target?.tagName?.toLowerCase();

            if (targetId !== 'zen-workspaces-button' && targetTagName !== 'zen-workspace-icons') {
                return;
            }

            BrowserCommands.openTab({ event });
        },
    };

    // --- Robust Initialization Logic ---
    function addStartupObserver() {
        try {
            if (typeof Services === 'undefined' || !Services.obs) {
                console.error("Zen Unfuck Tab: Services.obs is not available! Cannot guarantee proper initialization timing.");
                // Fallback: Try initializing after a short delay, might work in some environments
                setTimeout(safelyCallInit, 1000);
                return;
            }
            let delayedListener = (subject, topic) => {
                if (topic === "delayed-startup-finished" && subject === window) {
                    Services.obs.removeObserver(delayedListener, "delayed-startup-finished");
                    safelyCallInit(); // Initialize after startup is complete
                }
            };
            Services.obs.addObserver(delayedListener, "delayed-startup-finished");
        } catch (e) {
            console.error("Zen Unfuck Tab: Error setting up 'delayed-startup-finished' observer:", e);
             // Fallback: Try initializing after a delay
            setTimeout(safelyCallInit, 1000);
        }
    }

    function safelyCallInit() {
        try {
            if (window.zenUnfuckTab && typeof window.zenUnfuckTab.init === 'function') {
                window.zenUnfuckTab.init();
            } else {
                console.error("Zen Unfuck Tab: zenUnfuckTab or its init function is not defined.");
            }
        } catch (e) {
            console.error("Zen Unfuck Tab: Error *during* execution of zenUnfuckTab.init():", e);
        }
    }

    // Determine the best time to initialize
    try {
        // Prefer SessionStore's promise if available (common in modern Firefox userChromeJS contexts)
        if (typeof SessionStore !== 'undefined' && SessionStore.promiseInitialized?.then) {
            SessionStore.promiseInitialized.then(() => {
                // Use a minimal timeout to ensure the event loop turn completes after promise resolution
                setTimeout(safelyCallInit, 50);
            }).catch(e => {
                console.error("Zen Unfuck Tab: Error waiting for SessionStore promise. Falling back to observer.", e);
                addStartupObserver();
            });
        }
        // Fallback check for older methods or different environments
        else if (typeof gBrowserInit !== 'undefined' && gBrowserInit.delayedStartupFinished) {
            setTimeout(safelyCallInit, 50); // Short delay might still be prudent
        }
        // If neither indicator is available or ready, use the observer
        else {
            addStartupObserver();
        }
    } catch (e) {
        console.error("Zen Unfuck Tab: Error during initial startup check. Falling back to observer.", e);
        addStartupObserver(); // Ensure observer is added if checks fail
    }
    // --- End of Robust Initialization Logic ---
})();