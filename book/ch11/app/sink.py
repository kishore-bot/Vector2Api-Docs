"""A stand-in for a mail server on this computer: it takes every mail and prints who it is for."""

import socketserver


class Smtp(socketserver.StreamRequestHandler):
    def handle(self) -> None:
        self.wfile.write(b"220 sink\r\n")
        data = False
        for line in self.rfile:
            if data:
                if line == b".\r\n":
                    data = False
                    self.wfile.write(b"250 ok\r\n")
                elif line.startswith((b"To:", b"Subject:")):
                    print(line.decode().strip(), flush=True)
                continue
            word = line[:4].upper()
            if word == b"DATA":
                data = True
                self.wfile.write(b"354 go\r\n")
            elif word == b"QUIT":
                self.wfile.write(b"221 bye\r\n")
                return
            else:
                self.wfile.write(b"250 ok\r\n")


socketserver.ThreadingTCPServer.allow_reuse_address = True
socketserver.ThreadingTCPServer(("127.0.0.1", 18641), Smtp).serve_forever()
