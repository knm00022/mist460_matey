def db_error_message(e: Exception) -> str:
    """Pull the readable message out of a pymssql error.

    pymssql errors look like:
        (50004, b"This time slot is no longer available. ... DB-Lib error message ...")
    We keep only the SQL Server message so the UI can show it to the user.
    """
    if len(e.args) >= 2 and isinstance(e.args[1], (bytes, bytearray)):
        message = e.args[1].decode("utf-8", errors="replace")
        return message.split("DB-Lib error message")[0].strip()
    return str(e)


def fetch_all_rows(cursor) -> list:
    """cursor.fetchall() that returns [] when a stored procedure finds no rows.

    After cursor.callproc(), pymssql raises
        OperationalError: Statement not executed or executed statement has no resultset
    instead of returning an empty list, which made searches with no matches
    (and users with no reservations) return a 500 error.
    """
    try:
        return cursor.fetchall()
    except Exception as e:
        if "no resultset" in str(e):
            return []
        raise
