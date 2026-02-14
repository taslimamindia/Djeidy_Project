import logging
from logging.handlers import RotatingFileHandler
from pathlib import Path


LOG_DIR = Path(__file__).resolve().parent.parent / "logs"
LOG_DIR.mkdir(parents=True, exist_ok=True)

LOG_FILE = LOG_DIR / "app.log"


def _get_logger() -> logging.Logger:
	"""Return a centrally configured logger."""

	logger = logging.getLogger("djeidy_app")

	if logger.handlers:
		return logger

	logger.setLevel(logging.INFO)

	formatter = logging.Formatter(
		"%(asctime)s - %(name)s - %(levelname)s - %(message)s",
		datefmt="%Y-%m-%d %H:%M:%S",
	)

	file_handler = RotatingFileHandler(
		LOG_FILE,
		maxBytes=1_000_000,
		backupCount=5,
		encoding="utf-8",
	)
	file_handler.setFormatter(formatter)
	logger.addHandler(file_handler)

	console_handler = logging.StreamHandler()
	console_handler.setFormatter(formatter)
	logger.addHandler(console_handler)

	return logger


def log_info(message: str) -> None:
	"""Log an informational message centrally.

	:param message: Text to log at INFO level
	"""

	logger = _get_logger()
	logger.info(message)


def log_error(message: str) -> None:
	"""Log an error message centrally.

	:param message: Text to log at ERROR level
	"""

	logger = _get_logger()
	logger.error(message)

