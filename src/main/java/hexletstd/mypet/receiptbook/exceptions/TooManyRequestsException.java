package hexletstd.mypet.receiptbook.exceptions;

/**
 * Превышен лимит частоты запросов.
 */
public class TooManyRequestsException extends RuntimeException {
	private final long retryAfterSeconds;

	public TooManyRequestsException(String message, long retryAfterSeconds) {
		super(message);
		this.retryAfterSeconds = retryAfterSeconds;
	}

	public long getRetryAfterSeconds() {
		return retryAfterSeconds;
	}
}
