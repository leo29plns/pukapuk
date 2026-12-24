import { createInterface } from "node:readline";
import { Writable } from "node:stream";

interface PasswordStreams {
  input: NodeJS.ReadableStream & { isTTY?: boolean };
  output: NodeJS.WritableStream;
}

/**
 * Reads a password: typed twice and hidden in a terminal, or taken from the
 * first line when the input is piped.
 */
export async function readPassword(
  { input, output }: PasswordStreams = {
    input: process.stdin,
    output: process.stderr,
  },
): Promise<string> {
  const interactive = input.isTTY === true;
  const reader = createInterface({
    input,
    // Receives the echo of every key, which must not be shown.
    output: new Writable({ write: (_chunk, _encoding, done) => done() }),
    terminal: interactive,
  });
  const lines = reader[Symbol.asyncIterator]();
  const ask = async (question: string): Promise<string> => {
    if (interactive) {
      output.write(question);
    }
    const line = await lines.next();
    if (interactive) {
      output.write("\n");
    }
    // Ctrl+C, Ctrl+D or an empty pipe.
    if (line.done) {
      throw new Error("No password given");
    }
    return line.value;
  };

  try {
    const password = await ask("Password: ");
    if (interactive && (await ask("Repeat the password: ")) !== password) {
      throw new Error("The two passwords are different");
    }
    return password;
  } finally {
    reader.close();
  }
}
