const en = {

  // Common

  'nav.show_amount': 'Show amounts',

  'nav.hide_amount': 'Hide amounts',

  'app.tagline': 'Net worth review',

  'settings.local_only': 'Data stored locally',

  'app.name': 'Snapworth',

  'common.save': 'Save',

  'common.cancel': 'Cancel',

  'common.delete': 'Delete',

  'common.edit': 'Edit',

  'common.confirm': 'Confirm',

  'common.back': 'Back',

  'common.add': 'Add',

  'common.search': 'Search',

  'common.settings': 'Settings',

  'common.close': 'Close',



  // Navigation

  'nav.overview': 'Overview',

  'nav.entry': 'Entry',

  'nav.review': 'Review',

  'nav.analytics': 'Analytics',

  'nav.accounts': 'Accounts',

  'nav.settings': 'Settings',



  // Dashboard

  'dashboard.net_worth': 'Net Worth',

  'dashboard.assets_total': 'Total Assets',

  'dashboard.liabilities_total': 'Total Liabilities',

  'dashboard.mom_change': 'MoM',

  'dashboard.ytd_change': 'YTD',

  'dashboard.no_current_data': 'No data this month',

  'dashboard.go_record': 'Record this month →',

  'dashboard.net_worth_trend': 'Net Worth Trend',
  'dashboard.monthly_avg': 'Monthly avg',
  'dashboard.annualized': 'Per year',
  'dashboard.growth_hint': 'Based on the last {points} recorded months spanning {months}; per year = monthly × 12',

  'dashboard.asset_composition': 'Asset Composition',
  'dashboard.liability_composition': 'Debt Composition',

  'dashboard.last_12_months': '12M',

  'dashboard.this_year': 'YTD',

  'dashboard.all_time': 'All',

  'dashboard.click_data_point': 'Click data point for monthly review',

  'dashboard.entry_incomplete': "This month isn't complete yet",

  'dashboard.filled_count': '{filled}/{total} accounts filled',

  'dashboard.record_this_month': 'Record',

  'dashboard.view_this_month': 'View',
  'dashboard.view_review': 'Monthly review',

  'dashboard.net_worth_goal': 'Net Worth Goal',

  'dashboard.set_goal': 'Set a net worth goal',

  'dashboard.track_milestone': 'Track your financial milestones',

  'dashboard.goal_achieved': 'Goal achieved!',

  'dashboard.current_goal': 'Current {current} · Goal {goal}',

  'dashboard.still_need': '{amount} to go',

  'dashboard.modify': 'Modify',

  'dashboard.backup_title': 'Data is stored on this device only',

  'dashboard.backup_desc': 'Data lives only in this browser and is lost if the cache is cleared or the device changes. Export an encrypted backup to external storage regularly.',

  'dashboard.backup_desc_stale': 'It has been {days} days since your last backup. Data lives only in this browser and is lost if the cache is cleared or the device changes — refresh your backup file.',

  'dashboard.export_backup': 'Export backup',

  'dashboard.got_it': 'Got it',

  'dashboard.streak': '🔥 {count} month streak',

  'dashboard.empty_title': 'No records yet',

  'dashboard.empty_desc': "Add an account and record your first month's balance",

  'dashboard.start_entry': 'Start recording',

  'dashboard.add_account': 'Add account',

  'dashboard.see_compare': 'Record one entry to see comparison',

  'dashboard.missing_rates': 'Some foreign accounts missing rates',

  'dashboard.view_rates': 'View exchange rates',



  // Entry page

  'entry.title': 'Entry',

  'entry.copy_prev_month': 'Copy previous month',

  'entry.clear_all': 'Clear all',

  'entry.complete_month': 'Complete this month',

  'entry.net_worth': "This month's net worth",

  'entry.progress': 'Progress {filled}/{total}',

  'entry.all_filled': 'All accounts filled!',

  'entry.currency': 'Currency',

  'entry.exchange_rate': 'Exchange rate',

  'entry.auto_fetch': 'Auto-fetch',

  'entry.fetching': 'Fetching...',

  'entry.rate_date': 'Rate date',

  'entry.enter_rate': 'Enter rate',

  'entry.prev_balance': 'Prev. balance',

  'entry.this_month': "This month's balance",

  'entry.same_as_above': 'Same',

  'entry.note_placeholder': 'Note (optional)',


  'entry.fill_latest': 'Fill latest balance',

  'entry.no_accounts': 'No accounts yet. Add one to start recording.',



  // Accounts page

  'accounts.title': 'Accounts',

  'accounts.add': 'Add',

  'accounts.search_placeholder': 'Search accounts...',

  'accounts.all_types': 'All types',

  'accounts.asset': 'Assets',

  'accounts.liability': 'Liabilities',

  'accounts.all_categories': 'All categories',

  'accounts.all_currencies': 'All currencies',

  'accounts.archived': 'Archived ({count})',

  'accounts.archive': 'Archive',

  'accounts.unarchive': 'Restore',

  'accounts.archive_account': 'Archive Account',

  'accounts.archive_desc': 'After archiving, it will no longer count towards net worth from this month onward.',

  'accounts.select_archive_month': 'Select archive month',

  'accounts.archive_effect': "Will not count in net worth from {month} onwards. Historical data before {month} remains unchanged.",

  'accounts.confirm_archive': 'Archive',

  'accounts.empty': 'No accounts yet. Tap Add in the top right.',

  'accounts.manage_subaccounts': 'Manage sub-accounts',
  'accounts.view_detail': 'Trends & history',

  'accounts.subaccount_count': '{count} sub-accounts',



  // Settings page

  'settings.title': 'Settings',

  'settings.book_name': 'Book name',

  'settings.base_currency': 'Base currency',

  'settings.privacy_mode': 'Privacy mode',

  'settings.privacy_mode_desc': 'Hide all amount numbers',

  'settings.theme': 'Theme',

  'settings.theme_system': 'System',

  'settings.theme_light': 'Light',

  'settings.theme_dark': 'Dark',

  'settings.invert_color': 'Change colors',

  'settings.invert_color_desc': 'Red for gains (Chinese convention)',

  'settings.language': 'Language',

  'settings.chinese': '简体中文',

  'settings.english': 'English',

  'settings.net_worth_goal': 'Net worth goal',

  'settings.goal_desc': 'Show goal progress on home',

  'settings.rates_settings': 'Exchange Rates',

  'settings.auto_fetch_rates': 'Auto-fetch rates after entry',

  'settings.auto_fetch_rates_desc': 'Automatically pull FX rates after completing a monthly entry',

  'settings.data_source': 'Data sources',

  'settings.ecb_source': 'Historical rates: ECB (official reference rates, business days, since 1999)',

  'settings.currency_api_source': "Current month: currency-api (faster updates, more currencies)",

  'settings.export_backup': 'Export encrypted backup',

  'settings.import_backup': 'Import backup',

  'settings.export_csv': 'Export CSV',
  'settings.export_xlsx': 'Export Excel (multi-sheet)',

  'settings.import_csv': 'Import CSV',

  'settings.about': 'About',

  'settings.version': 'Version',



  // Review page

  'review.title': 'Monthly Review',

  'review.summary': 'Monthly summary',

  'review.top_changes': 'Top movers',

  'review.debt_ratio': 'Debt ratio',

  'review.healthy': 'Healthy',

  'review.warning': 'Watch',

  'review.danger': 'High',

  'review.monthly_note': 'Monthly note',

  'review.note_placeholder': 'Write something... (optional)',

  'review.tags': 'Tags',

  'review.save_note': 'Save note',



  // Analytics page
  'analytics.view_review': 'Month review',

  'analytics.title': 'Analytics',

  'analytics.net_worth_trend': 'Net Worth Trend',

  'analytics.composition_trend': 'Composition Trend',

  'analytics.category_breakdown': 'By Category',

  'analytics.top_changes': 'Top Movers',

  'analytics.composition_detail': 'Composition detail',



  // Rates page

  'rates.title': 'Exchange Rates',

  'rates.month': 'Month',

  'rates.rate_desc': 'Base: 1 {base}. Each month stores its own rate. Changing historical rates affects historical net worth.',

  'rates.no_foreign_accounts': 'No foreign currency accounts',

  'rates.no_foreign_accounts_desc': "All accounts use {base} as base currency. No exchange rates needed. Add a foreign currency account and rates will appear here.",

  'rates.fetch_rates': 'Fill missing rates',

  'rates.fetching': 'Fetching...',

  'rates.update_this_month': 'Update this month',

  'rates.only_fill_missing': 'Only fills gaps, no overwrites',

  'rates.rules_title': 'How it works',

  'rates.rules_only_missing': '• Only fills missing months, never overwrites existing rates',

  'rates.rules_current': '• Current month = latest data; historical months = end-of-month',

  'rates.rules_source': '• Data sources: ECB + currency-api',

  'rates.no_records': 'No rates for this month yet',

  'rates.have_foreign_accounts': "You have {count} foreign currency account(s) ({names}). Tap 'Fill missing rates' above to populate.",

  'rates.month_rates': '{month} Rates',

  'rates.per_foreign': '1 foreign = ? {base}',

  'rates.auto_fetch_settings': 'Auto-fetch after entry',

  'rates.auto_fetch_desc': 'Automatically pull FX rates after completing a monthly entry',

  'rates.data_sources': 'Data sources',

  'rates.history_ecb': 'Historical: European Central Bank (official reference, business days, since 1999)',

  'rates.current_api': 'Current month: currency-api (faster updates, more currencies)',

  'rates.rate_overview': 'Monthly Overview',

  'rates.click_to_switch': 'Click data points to switch month',

  'rates.add_custom_rate': 'Add custom rate',

  'rates.select_currency': 'Select currency',

  'rates.enter_rate': 'Enter rate',



  // Onboarding

  'onboarding.welcome': 'Welcome to Snapworth',

  'onboarding.tagline': '3 minutes a month, see your full financial picture',

  'onboarding.next': 'Next',

  'onboarding.skip': 'Skip',

  'onboarding.start_setup': 'Start setup',

  'onboarding.done': 'Done',



  // Account edit

  'account_edit.new': 'New Account',

  'account_edit.edit': 'Edit Account',

  'account_edit.name': 'Account name',

  'account_edit.name_placeholder': 'e.g. Chase Checking, Vanguard',

  'account_edit.type': 'Type',

  'account_edit.category': 'Category',
  'account_edit.custom_category': 'Custom category',
  'account_edit.custom_category_placeholder': 'Enter custom category name',

  'account_edit.currency': 'Currency',
  'account_edit.currency_hint': 'Changing the currency does not rewrite history: months already saved keep their original currency. To apply it to the current month, tap Done on the entry page again. To change a past month, re-save that month (the amount stays the same, only the currency changes).',

  'account_edit.icon': 'Icon',

  'account_edit.color': 'Color',

  'account_edit.include_in_networth': 'Include in net worth',

  'account_edit.include_in_networth_desc': "Turn off to exclude from net worth calculations",

  'account_edit.note': 'Note',

  'account_edit.note_placeholder': 'Optional',

  'account_edit.delete_confirm_placeholder': 'Type "{name}"',

  'account_edit.delete_confirm_label': 'Type account name to confirm',

  'account_edit.custom_emoji': 'Or paste custom emoji',

  'account_edit.emoji_hint': 'Emoji, custom text, or image',

  'account_edit.custom_icon_placeholder': 'Type 1–2 chars or any emoji (e.g. IB)',

  'account_edit.upload_image': 'Upload image',

  'account_edit.remove_image': 'Remove image',

  'account_edit.image_invalid': 'Please choose a valid image file (max 5MB)',

  'account_edit.crop_title': 'Crop icon',

  'account_edit.crop_hint': 'Drag to reposition, slide to zoom',

  'account_edit.crop_zoom': 'Zoom',

  'account_edit.no_color': 'No color',

  'account_edit.subaccount_name_placeholder': 'Shows category name if empty',

  'account_edit.subaccount_name': 'Sub-account name (optional)',

  'account_edit.sub_icon': 'Icon',
  'account_edit.sub_icon_custom': 'Or paste a custom emoji',
  'account_edit.sub_icon_inherit_hint': 'Follows the account icon until you set one',
  'account_edit.sub_color': 'Color',
  'account_edit.sub_color_preview': 'Preview',
  'account_edit.sub_reset_style': 'Inherit from account',

  'account_edit.subaccounts_desc': 'Different pots within the same institution (e.g. cash, investment, credit card) can have their own icon and color to tell them apart',

  'account_edit.add_subaccount': 'Add sub-account',

  'account_edit.subaccounts': 'Sub-accounts',

  'account_edit.bank_picker': 'Quick bank picker (or type your own)',

  'account_edit.templates': 'Choose template',

  'account_edit.delete_account': 'Delete account',

  'account_edit.delete_warning': 'All history for this account will be permanently deleted. This cannot be undone.',

  'account_edit.confirm_delete': 'Delete',



  // Account detail

  'account_detail.history': 'History',

  'account_detail.balance_trend': 'Balance Trend',

  'account_detail.no_history': 'No history yet',



  // Toasts

  'toast.success': 'Success',

  'toast.error': 'Error',

  'toast.fill_all': 'Please fill in all account balances',

  'toast.invalid_number': 'Enter a valid number',

  'toast.no_rate': 'No rate found for this currency',

  'toast.fetch_failed': 'Fetch failed',

  'toast.filled_from_prev': 'Filled {count} accounts from latest balance',

  'toast.no_history': 'No historical data to fill',

  'entry.recorded_on': 'Recorded on',
  'account_detail.no_subaccounts': 'No sub-accounts',
  'dashboard.asset_label': 'Assets',
  'dashboard.liability_label': 'Liabilities',
  'analytics.category_trend': 'Trend',
  'analytics.focus': 'Focus',
  'analytics.gainers': 'Gainers',
  'analytics.losers': 'Losers',
  'review.top_changes_subtitle': 'Categories with largest change vs last month. Tap to drill down.',
  'review.complete_title': 'Complete this month?',
  'review.complete_desc': 'You can add notes and tags on the review page later.',
  'review.complete_confirm': 'Complete',
  'settings.appearance': 'Appearance',
  'settings.danger_zone': 'Danger Zone',
  'settings.debt_threshold': 'Debt Health Thresholds',
  'settings.debt_threshold_desc': 'Custom healthy/watch/high debt ratio boundaries (%)',
  'settings.healthy_line': 'Healthy line',
  'settings.danger_line': 'High line',
  'settings.below_healthy': 'Below healthy',
  'settings.between': 'Between',
  'settings.above_danger': 'Above high',
  'settings.rates_desc': 'Maintain FX rates by month',
  'settings.auto_backup': 'Auto backup',
  'settings.backup_now': 'Backup now',
  'settings.auto_backup_desc': 'Auto-saves a copy after each monthly entry (max 5). Export backups to external storage regularly.',
  'settings.export_backup_subtitle': '.snapvault · password / recovery / key file',
  'settings.export_csv_desc': 'Analyze in Excel',
  'settings.export_xlsx_desc': 'Separate sheets for amounts, accounts & rates',
  'settings.import_data': 'Import data',
  'settings.import_data_desc': 'Supports .snapvault, .csv, and .xlsx',
  'settings.clear_data': 'Clear all data',
  'settings.clear_data_warning': 'Cannot be undone',
  'settings.invert_color_alt': 'Green for gains (international)',
  'settings.backing_up': 'Backing up...',
  'settings.import_merged': 'Merge complete. Auto-backup created.',
  'settings.import_replaced': 'Replace complete. Auto-backup of previous data created.',
  'settings.old_backup_warning': 'This is an old-format backup. Please re-export.',
  'settings.clear_data_confirm': 'Clear all data? This cannot be undone!',
  'dashboard.tagline': '3 minutes a month, see your full financial picture',

  // Goal forecast
  'dashboard.forecast_need_more_data': 'Record one more month to unlock a forecast',
  'dashboard.forecast_no_growth': 'No net worth growth in the last {months} months — no forecast',
  'dashboard.forecast_too_far': 'Over 50 years at the current pace — no forecast',
  'dashboard.forecast_eta': 'On track for {month} (~{months} months)',
  'dashboard.forecast_how': 'How?',
  'dashboard.forecast_title': 'How the growth rate is calculated',
  'dashboard.forecast_window': 'Window',
  'dashboard.forecast_window_full': '{count} consecutive months, all recorded',
  'dashboard.forecast_window_gap': '{recorded} of {span} calendar months recorded — gaps spread over real time',
  'dashboard.forecast_net_gain': 'Net gain',
  'dashboard.forecast_rate': 'Rate',
  'dashboard.forecast_per_month': 'net gain ÷ calendar months',
  'dashboard.forecast_remaining': 'Remaining',
  'dashboard.forecast_eta_label': 'ETA',
  'dashboard.forecast_months_unit': 'months',

  // Backfill missing months
  'dashboard.gap_hint': '{count} months not recorded',

  // Sub-account ordering / editing
  'account_edit.drag_reorder': 'Drag to reorder',
  'account_edit.delete_subaccount': 'Delete sub-account',
  'account_edit.suffix_credit_card': ' Credit Card',
  'account_edit.suffix_debit_card': ' Debit Card',
  'account_edit.need_one_subaccount': 'At least one sub-account is required',
  'account_edit.duplicate_name': 'An account named “{name}” already exists',
  'account_edit.account_deleted': 'Account deleted',
  'accounts.not_included': 'Excluded from net worth',
  'common.saved': 'Saved',

  // Wrap-up: extra toast keys
  'toast.archived': 'Archived',
  'toast.unarchived': 'Restored',
  'toast.all_filled': 'All accounts filled!',
  'toast.folder_auth_expired': 'Folder authorization expired; auto-backup paused. Restore it in Settings.',

  // Wrap-up: rates page status messages
  'rates.status_no_foreign': 'No foreign currency accounts — nothing to fill',
  'rates.status_no_snapshots': 'No snapshot data',
  'rates.status_nothing_to_refetch': 'Nothing to re-fetch',
  'rates.status_all_complete': 'All months already have rates',
  'rates.status_updated': 'Updated {count} rates (data date: {date})',
  'rates.status_already_latest': 'Rates already up to date (data date: {date})',
  'rates.status_backfill_done': 'Backfill complete: {months} months, {records} records',
  'rates.status_date_range': 'Data date range: {from} ~ {to}',
  'rates.status_failed_months': 'Failed for {count} month(s): {months}',
  'rates.status_failed_api_note': '(Free FX API only keeps recent data; set older months manually)',
  'rates.status_backfill_failed': 'Backfill failed',

  // Wrap-up: onboarding extra keys
  'onboarding.slide_intro_title': '3 minutes a month',
  'onboarding.slide_intro_desc': 'Like stepping on a scale each month — record all account balances and see your assets at a glance.',
  'onboarding.slide_data_title': 'Your data is yours',
  'onboarding.slide_data_desc': 'Everything stays on this device, end-to-end encrypted backup, never uploaded to any third-party server.',
  'onboarding.slide_view_title': 'See the big picture',
  'onboarding.slide_view_desc': 'Net worth trend, composition, month-over-month changes — observe assets via snapshots, not transactions.',
  'onboarding.create_book': 'Create book',
  'onboarding.create_book_desc': 'Takes seconds, editable anytime',
  'onboarding.book_name': 'Book name',
  'onboarding.base_currency': 'Base currency',
  'onboarding.quick_add_accounts': 'Quick add accounts (multi-select)',
  'onboarding.or': 'or',
  'onboarding.import_data': 'Import existing data',
  'onboarding.import_supported': 'Supports .snapvault encrypted backup, .csv and .xlsx import',
  'onboarding.default_book_name': 'My Ledger',
  'onboarding.imported_book_name': 'Imported Ledger',

  // CSV export headers (follow UI language)
  'csv.month': 'Month',
  'csv.total_assets': 'Total Assets',
  'csv.total_liabilities': 'Total Liabilities',
  'csv.net_worth': 'Net Worth',
  'csv.archived_status': 'Archived',
  'csv.yes': 'Yes',
  'csv.no': 'No',
  'csv.default_account': 'Default Account',
  'csv.section_accounts': 'Account Info',
  'csv.section_rates': 'Exchange Rates',
  'csv.section_overrides': 'Currency Overrides',
  'csv.sheet_amounts': 'Amounts',
  'csv.col_name': 'Column',
  'csv.rate_manual': 'Manual entry',
  'csv.base_tag': 'base',
  'csv.col_index': 'Col',
  'csv.col_parent': 'Account',
  'csv.col_sub': 'Sub-account',
  'csv.col_currency': 'Currency',
  'csv.col_type': 'Type',
  'csv.col_category': 'Category',
  'csv.col_in_networth': 'In Net Worth',
  'csv.col_archived_month': 'Archived Month',
  'csv.col_hidden': 'Hidden',
  'csv.col_icon': 'Icon',
  'csv.col_color': 'Color',
  'csv.col_note': 'Note',
  'csv.col_rate': 'Rate',
  'csv.col_date': 'Date',

  // Wrap-up: a few extra rates-page keys
  'rates.all_same': 'All months identical',
  'rates.different_values': '{count} different values',
  'rates.more_options': 'More options',
  'rates.data_date': 'Data date: {date}',

  // Account categories
  'category.cash': 'Cash / Checking',
  'category.savings': 'Savings / Time deposit',
  'category.investment': 'Investments (funds/stocks)',
  'category.alternative': 'Alternative assets',
  'category.real_estate': 'Real estate',
  'category.insurance': 'Insurance cash value',
  'category.receivable': 'Receivables',
  'category.other_asset': 'Other assets',
  'category.credit_card': 'Credit card',
  'category.mortgage': 'Mortgage',
  'category.car_loan': 'Auto loan',
  'category.consumer_loan': 'Consumer loan',
  'category.payable': 'Payables',
  'category.other_liability': 'Other liabilities',

  // Debt health
  'health.healthy': 'Healthy',
  'health.warning': 'Caution',
  'health.danger': 'High',
  'health.criteria_title': 'Criteria',
  'health.criteria_healthy': 'Healthy',
  'health.criteria_warning': 'Caution',
  'health.criteria_danger': 'High',
  'health.debt_ratio': 'Debt ratio',

  // Dashboard / common UI
  'dashboard.my_book': 'My Ledger',
  'dashboard.mom': 'MoM',
  'dashboard.compare_with': 'vs {month}',
  'dashboard.record_to_compare': 'Record a month to see the comparison',
  'dashboard.missing_rates_detail': '{count} currencies missing rates; the following accounts are excluded from total assets',
  'dashboard.go_settings': 'Go to settings',
  'dashboard.go_record_month': 'Record this month’s balance →',
  'dashboard.edit': 'Edit',
  'dashboard.current': 'Current',
  'dashboard.goal_label': 'Goal',
  'dashboard.remaining': 'Remaining',

  // Charts
  'chart.networth': 'Net worth',
  'chart.asset': 'Assets',
  'chart.liability': 'Liabilities',
  'chart.not_recorded': 'Not recorded',
  'chart.fill': 'Click to fill in',
  'chart.vs_prev': 'vs last',

  // Account detail
  'account_detail.liability_suffix': ' · Liability',

  // Composition chart
  'composition.no_data_type': 'No {type} data',
  'composition.total': 'Total',
  'composition.zero_omitted': '{count} account(s) with zero balance, not listed',

  // Common
  'common.no_data': 'No data',
  'common.loading': 'Loading...',
  'common.show_amount': 'Show amounts',
  'common.hide_amount': 'Hide amounts',

  // Top changes card
  'top_changes.title': 'Biggest changes',
  'top_changes.no_accounts': 'No accounts changed in this category',

  // Net change breakdown (review page)
  'breakdown.title': 'Where the change came from',
  'breakdown.title_down': 'Where the decrease came from',
  'breakdown.subtitle': '{from} → {to}, contribution of each category',
  'breakdown.category_contribution': 'Category contribution',
  'breakdown.liability': 'Debt',
  'breakdown.total': 'Total (= net worth change)',
  'breakdown.other': '{count} other items',
  'breakdown.collapse': 'Collapse',
  'breakdown.no_change': 'No change versus the prior period',
  'breakdown.no_accounts': 'No account changed in this category',
  'breakdown.balance_change': 'Balance',
  'breakdown.fx_impact': 'FX',

  // Composition shift (review page)
  'composition_shift.title': 'How the mix shifted',
  'composition_shift.subtitle': 'Share of total assets in each month',
  'composition_shift.pp': 'pp',
  'composition_shift.pp_hint': 'percentage points (1pp = 1%)',
  'composition_shift.other': '{count} other items',
  'composition_shift.collapse': 'Collapse',
  'composition_shift.no_data': 'No asset data in either month',

  // Currency composition (analytics currency tab)
  'currency.title': 'Share by currency',
  'currency.all': 'All currencies',
  'currency.group_category': 'By category',
  'currency.group_currency': 'By currency',
  'currency.group_hint': 'A single currency is selected, so category is the only grouping',
  'currency.subtitle': 'Share after conversion; hover for the original amount and rate, tap a slice for detail',
  'currency.original': 'Original',
  'currency.rate': 'Rate',
  'currency.base_rate': 'Base currency',
  'currency.total': 'Total',
  'currency.original_total': 'Total in this currency',
  'currency.inside_subtitle': 'Category breakdown in the original currency, no conversion',
  'currency.missing_title': '{count} accounts have no exchange rate and are excluded',
  'currency.missing_action': 'Add exchange rates',
  'currency.filter_missing_rate': 'No exchange rate for {currency} this month, so amounts cannot be converted',

  // Common
  'common.all': 'All',
  'common.drag_reorder': 'Drag to reorder',

  // Analytics page
  'analytics.debt_ratio': 'Debt-to-asset ratio',
  'analytics.summary_view': 'View',
  'analytics.summary_write': 'Write',
  'analytics.summary_empty': 'No note for this month yet — tap to write one →',
  'analytics.ytd': 'Year to date',
  'analytics.kpi_net_worth': 'Net Worth',
  'analytics.kpi_mom': 'MoM',
  'analytics.kpi_yoy': 'YoY',
  'analytics.kpi_mom_short': 'vs last month',
  'analytics.kpi_best_category': 'Top Category',
  'analytics.kpi_best_none': 'No change',
  'analytics.kpi_no_data': 'No prior data',
  'analytics.mom_ranking': 'Month-over-month changes',
  'analytics.tab_structure': 'Structure & Trends',
  'analytics.tab_compare': 'Compare',
  'net_change_bar.title': 'Monthly Net Change',
  'net_change_bar.click_hint': 'Click a bar to view review',
  'net_change_bar.need_two': 'Record at least 2 months to see monthly changes',
  'net_change_bar.avg': 'Avg',
  'net_change_bar.positive_months': '{up}/{total} positive months',
  'net_change_bar.tooltip_hint': 'Click to view review',
  'analytics.total_up': '{count} up',
  'analytics.total_down': '{count} down',
  'analytics.total_net': 'Net',
  'analytics.per_page': 'Per page',
  'analytics.no_change_data': 'No change data yet',

  // Accounts list
  'accounts.edit_subaccount': 'Edit sub-account',
  'accounts.archived_count': 'Archived ({count})',
  'accounts.not_counted': ' · Excluded',

  // Sankey diagram
  'flow.total': 'Total',

  // Category trend chart
  'category_trend.empty': 'No category trend data yet',
  'category_trend.amount': 'Amount',
  'category_trend.share': 'Share',
  'category_trend.filter_all': 'All (stacked)',
  'category_trend.all_categories': 'All categories',
  'category_trend.all_accounts': 'All accounts',
  'category_trend.group_category': 'By category',
  'category_trend.group_account': 'By account',

  // Review page
  'review.mom_last_month': 'MoM vs last month',
  'review.compare_with': 'vs {month}',
  'review.month_suffix': '{month} Review',
  'review.first_month': 'First recorded month',
  'review.month_net_worth': "This month's net worth",
  'review.overview': 'Assets & liabilities',
  'review.debt_level': 'Debt level',
  'review.assets': 'Assets',
  'review.liabilities': 'Liabilities',
  'review.debt_ratio_short': 'Debt ratio',
  'review.criteria': 'Criteria',
  'review.formula': 'Debt ratio = total liabilities ÷ total assets × 100%',
  'review.custom_threshold': 'Thresholds can be customized in Settings',
  'review.tag_placeholder': 'Tag name',
  'review.backup_tip': 'Export an encrypted backup when done to protect against browser data cleanup',
  'review.complete_review': 'Complete review',
  'review.done_title': '{month} review complete!',
  'review.done_desc': 'Another month recorded — keep it up',
  'review.vs_last_month': 'vs last month',
  'review.no_backup_warn': 'Review saved, but your data has no backup yet',
  'review.no_backup_desc': "You don't have any backup file yet. Data lives only on this device — clearing the cache or switching phones loses everything.",
  'review.backup_stale': 'Last backup was {days} days ago — spend a minute refreshing it.',
  'review.backup_now': 'Back up now',
  'review.later': 'Later',
  'review.view_trend': 'View trend',
  'review.back': 'Back',
  'review.no_data': 'No data to review yet — record a month first',
  'review.tab_monthly': 'Monthly',
  'review.tab_annual': 'Annual',
  'review.year_suffix': '{year}',
  'review.annual_net_worth': 'Net worth as of {month}',
  'review.annual_recorded': 'Recorded',
  'review.annual_recorded_val': '{count} mo',
  'review.best_month': 'Best month',
  'review.worst_month': 'Worst month',
  'review.annual_tags_notes': 'Annual tags & notes',
  'review.annual_no_notes': 'No review notes or tags recorded for this year',
  'review.all_tags': 'All',
  'review.annual_need_two': 'Only one month recorded — add more months to see annual changes',

  // Preset review tags
  'tag.salary': 'Salary',
  'tag.bonus': 'Bonus',
  'tag.big_expense': 'Large expense',
  'tag.investment': 'Investment swing',
  'tag.repayment': 'Loan repayment',
  'tag.transfer': 'Transfer adjustment',
  'tag.other': 'Other',

  // Entry page
  'entry.add_account': 'Add account',
  'entry.net_worth_label': "This month's net worth",
  'entry.no_comparison': 'No comparison yet',
  'entry.recorded_at': 'Last recorded {date}',
  'entry.jump_next_empty': 'Jump to next empty',
  'entry.fill_recent': 'Fill latest',
  'entry.finish_save': 'Save & finish',
  'entry.finish': 'Finish',
  'entry.prev_month_short': 'Last month',
  'entry.recent_month': 'Latest {month}',
  'entry.rate_tip': 'Rate: 1 {currency} = {rate} {base}',
  'entry.rate_data_date': 'Data date: {date}',
  'entry.click_set_rate': 'Click to set rate',
  'entry.rate_source': 'Rates from the open-source API (@fawazahmed0/currency-api); only fetched when you click.',
  'entry.no_backup': "No backup file yet — data lives only on this device. Export one to be safe.",
  'entry.backup_stale': 'Last backup was {days} days ago; consider refreshing it.',

  // Settings - threshold validation
  'settings.warn_number': 'Enter a number between 0 and 100',
  'settings.warn_lt_danger': 'Must be lower than {line} ({value})',
  'settings.danger_number': 'Enter a number between 0 and 100',
  'settings.danger_gt_warn': 'Must be greater than {line} ({value})',

  // Settings - rates / section headings
  'settings.rates_manage': 'Exchange rates',
  'settings.rates_subtitle': 'Maintain monthly rates against {base}',
  'settings.section_book': 'Book',
  'settings.section_appearance': 'Appearance',
  'settings.section_data': 'Data',
  'settings.section_danger': 'Danger zone',
  'settings.health_legend_healthy': 'Healthy: below {line}',
  'settings.health_legend_danger': 'High: above {line}',
  'settings.goal_unset_placeholder': 'Not set',

  // Settings - footer
  'settings.about_line1': 'Snapworth v{version} · All data is stored locally in this browser.',
  'settings.about_line2': 'PWA storage may be cleared by the system (especially on iOS) - {action} regularly.',
  'settings.about_line3': 'Open source; nothing is ever uploaded.',

  // Auto backup to folder
  'backup.auto_title': 'Auto-backup to folder',
  'backup.disable': 'Disable',
  'backup.enable': 'Enable',
  'backup.intro': 'After each entry or import, an encrypted backup is written to the folder you pick. Sync that folder with a cloud drive for off-site storage.',
  'backup.location': 'Location: ',
  'backup.unknown': 'Unknown',
  'backup.permission_ok': 'Permission active - backups are written automatically',
  'backup.permission_degraded': 'Permission is temporarily downgraded after a browser restart; your first click on the page restores it and writes a backup. If it still fails, ',
  'backup.reauthorize': 'restore manually',
  'backup.install_hint': 'Tip: install this page as an app (install icon on the right of the Chrome address bar) and the browser keeps folder permission permanently - no restore needed after restarts.',
  'backup.write_now': 'Write now',
  'backup.unsupported': 'This browser cannot write to a folder automatically. Use "Export encrypted backup" instead, or switch to Chrome / Edge on desktop.',
  'backup.pwd_min': 'Password must be at least 8 characters',
  'backup.pwd_mismatch': 'The two passwords do not match',
  'backup.enable_failed': 'Failed to enable',
  'backup.enabled_msg': 'Enabled - backup written to "{folder}"',
  'backup.default_folder': 'the selected folder',
  'backup.disable_confirm': 'Disabling revokes folder permission and clears the locally stored backup password. Existing backup files are not deleted. Continue?',
  'backup.disabled_msg': 'Auto-backup to folder disabled',
  'backup.perm_restored': 'Permission restored',
  'backup.perm_denied': 'Permission denied - retry later or pick the folder again',
  'backup.perm_restored_written': 'Permission restored; a backup was written',
  'backup.writing': 'Writing...',
  'backup.written': 'Written to "{folder}"',
  'backup.write_failed': 'Write failed: {reason}',
  'backup.unknown_reason': 'unknown reason',
  'backup.permission_expired': 'Folder permission expired; the auto-backup could not be written',
  'backup.enable_dialog_title': 'Enable auto-backup to folder',
  'backup.enable_dialog_desc': 'After setting a dedicated backup password, a folder picker opens. The folder will contain',
  'backup.enable_dialog_desc2': ', overwritten after every entry or import.',
  'backup.enable_dialog_warn': 'This password is separate from manual export and lives only in this browser. Remember it - losing it makes the auto-backup undecryptable.',
  'backup.password_label': 'Backup password (at least 8 characters)',
  'backup.confirm_label': 'Confirm password',
  'backup.choose_folder': 'Choose folder and enable',
  'backup.restoring': 'Restoring...',
  'backup.undo_import': 'Undo this import',

  // Encrypted backup export
  'backup.export_desc': 'Set a backup password. Besides the password, a recovery code and a key file are generated as backup unlock methods - keep any one of them safe.',
  'backup.encrypting': 'Encrypting...',
  'backup.generate': 'Create encrypted backup',
  'backup.result_notice': 'Encrypted backup created. Besides the password there are two recovery methods - keep any one of them safe. Losing all three means the data cannot be recovered.',
  'backup.way1_title': 'Option 1: recovery code',
  'backup.copied': 'Copied',
  'backup.copy': 'Copy',
  'backup.recovery_hint': '30 digits in 6 groups. Write it on paper or store it in a password manager.',
  'backup.or': 'or',
  'backup.way2_title': 'Option 2: key file',
  'backup.download_key': 'Download .snapkey key file',
  'backup.key_hint': 'Store it in a cloud drive or on a USB stick, separate from the .snapvault file.',
  'backup.download_vault': 'Download .snapvault backup',
  'backup.acknowledge': 'I have saved the recovery code or key file and understand that losing them means the data cannot be recovered.',
  'backup.done': 'Done',

  // Import
  'import.reading': 'Reading...',
  'import.is_keyfile': 'This is a key file (.snapkey). Select the .snapvault backup file first, then choose the "Key file" unlock method.',
  'import.unknown_format': 'Unrecognized file format',
  'import.failed': 'Import failed: {reason}',
  'import.enter_password': 'Enter your password',
  'import.enter_recovery': 'Enter the recovery code',
  'import.enter_keyfile': 'Select a key file',
  'import.decrypt_ok': 'Decrypted. Choose how to import.',
  'import.invalid_keyfile': 'Not a valid key file',
  'import.keyfile_invalid': 'Invalid key file: {reason}',
  'import.delete_confirm': 'Confirm again: all accounts and records will be permanently deleted!',
  'import.undone': 'Import undone; data restored to its previous state.',
  'import.undo_failed': 'Undo failed: {reason}',
  'import.not_found_backup': 'Backup not found',
  'import.decrypt_title': 'Decrypt backup',
  'import.mode_password': 'Password',
  'import.mode_recovery': 'Recovery code',
  'import.mode_keyfile': 'Key file',
  'import.password_placeholder': 'Backup password',
  'import.keyfile_selected': 'Selected {id}.snapkey',
  'import.keyfile_pick': 'Click to select a .snapkey key file',
  'import.decrypting': 'Decrypting...',
  'import.decrypt_go': 'Decrypt and import',
  'import.mode_title': 'Choose import mode',
  'import.mode_desc': 'File parsed successfully. Choose how to handle the data:',
  'import.merge': 'Merge (recommended)',
  'import.merge_desc': 'Keep local data; only newer records from the file are applied',
  'import.overwrite': 'Overwrite',
  'import.overwrite_desc': 'Wipe all local data and restore from the file',
  'import.overwrite_warn_pre': 'Overwriting will ',
  'import.overwrite_warn_strong': 'clear',
  'import.overwrite_warn_post': ' all local accounts, snapshots, rates and review notes. Your current data is {action} first and can be undone after import.',
  'import.back': 'Back',
  'import.importing': 'Importing...',
  'import.confirm_overwrite': 'Overwrite',
  'import.account_title': 'Confirm account details',
  'import.account_desc': 'Review and adjust each account, then continue to choose an import mode.',
  'import.field_icon': 'Icon',
  'import.field_color': 'Color',
  'import.field_type': 'Type',
  'import.field_category': 'Category',
  'import.field_currency': 'Currency',
  'import.field_note': 'Note',
  'import.account_name_placeholder': 'Account name',
  'import.note_optional': 'Optional',
  'import.next': 'Next',

  // CSV format help
  'csv_help.title': 'CSV format guide',
  'csv_help.desc': 'Your CSV format could not be recognized. Please reorganize the file using one of these templates and import again.',
  'csv_help.wide': 'Monthly snapshot (wide)',
  'csv_help.wide_desc': 'One row per month, one column per account',
  'csv_help.transposed': 'Account snapshot (transposed)',
  'csv_help.transposed_desc': 'One row per account, one column per month',
  'csv_help.transaction': 'Transactions',
  'csv_help.transaction_desc': 'One row per transaction; supports separate income/expense columns',
  'csv_help.download_sample': 'Download sample',
  'csv_help.got_it': 'Got it',

  // CSV sample headers
  'csv_help.sample_wide': 'Month, Bank A, Wallet B, ...',
  'csv_help.sample_transposed': 'Account, 2025-01, 2025-02, ...',
  'csv_help.sample_transaction': 'Date, Account, Amount',

  // Compare two months
  'nav.compare': 'Compare',
  'compare.title': 'Compare Two Months',
  'compare.subtitle': 'Pick any two months to see how your net worth moved',
  'compare.month_from': 'From',
  'compare.from_value': 'from',
  'compare.month_to': 'To',
  'compare.swap': 'Swap',
  'compare.net_worth': 'Net Worth',
  'compare.change': 'Change',
  'compare.change_pct': 'Change %',
  'compare.cagr': 'Annualized (CAGR)',
  'compare.monthly': 'Monthly growth',
  'compare.cagr_sub': 'Annualized {rate} (extrapolated from {months} mo)',
  'compare.monthly_formula': 'Monthly = (End ÷ Start)^(1 ÷ Months) − 1',
  'compare.between': '{from} → {to}',
  'compare.cagr_formula_title': 'How it’s calculated',
  'compare.cagr_formula': 'CAGR = (End net worth ÷ Start net worth)^(12 ÷ Months) − 1',
  'compare.cagr_formula_hint': 'Assumes this month’s growth compounds for a full year; short spans magnify the rate — reference only.',
  'compare.assets': 'Assets',
  'compare.liabilities': 'Liabilities',
  'compare.category_deltas': 'Change by category',
  'compare.asset_change': 'Asset change',
  'compare.liability_change': 'Liability change',
  'compare.no_record': 'No record in {month}',
  'compare.need_two': 'Pick two different months to compare',
  'compare.invalid_base': 'CAGR unavailable — starting net worth is zero or negative',
  'compare.sign_flip': 'CAGR unavailable — net worth crossed zero',
  // Shared month picker (entry / analytics / compare)
  'month_picker.year': '{year}',
  'month_picker.month_num': '{month}',
  'month_picker.back_to_current': 'Back to current',
  'month_picker.back_to_latest': 'Back to latest',
}


export default en
